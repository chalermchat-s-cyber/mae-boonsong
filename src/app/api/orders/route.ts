import { NextResponse } from "next/server";

import { Prisma } from "@/generated/prisma/client";
import type { SubscriptionInterval } from "@/app/products-data";
import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";
import {
  configuredSubscriptionIntervals,
  getStoreConfiguration,
} from "@/lib/store-configuration";
import { createClient } from "@/lib/supabase/server";

const INTERVAL_WEEKS: Record<SubscriptionInterval, number | null> = {
  "one-time": null,
  "4w": 4,
  "6w": 6,
  "8w": 8,
} as const;

type CheckoutLine = {
  productId: string;
  variantId: string;
  quantity: number;
  subscription: SubscriptionInterval;
};

class CheckoutError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function promotionDiscount(data: unknown, base: number): number {
  const type =
    typeof data === "object" && data && "type" in data
      ? String(data.type)
      : "";
  const pct = type.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pct) return Math.round(base * (Number(pct[1]) / 100));
  const amount = type.replace(/,/g, "").match(/(?:฿|บาท)\s*(\d+)/);
  return amount ? Math.min(base, Number(amount[1])) : 0;
}

/**
 * Creates an order for the signed-in customer inside a serializable transaction.
 * Server-owned prices are recalculated, stock is reserved atomically, promotion
 * usage is recorded, and auditable stock movements are created with the order.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const body = await req.json();
  const delivery = body.delivery ?? {};
  const name = String(delivery.name ?? "").trim();
  const phone = String(delivery.phone ?? "").trim();
  const address = String(delivery.address ?? "").trim();
  if (!name || !phone || !address) {
    return NextResponse.json(
      { error: "กรุณากรอกชื่อ เบอร์โทร และที่อยู่จัดส่ง" },
      { status: 400 },
    );
  }

  const rawLines: CheckoutLine[] = Array.isArray(body.lines) ? body.lines : [];
  if (rawLines.length === 0 || rawLines.length > 50) {
    return NextResponse.json({ error: "invalid cart" }, { status: 400 });
  }

  await prisma.profile.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId,
      displayName:
        String(claimsData.claims.user_metadata?.display_name ?? "").trim() ||
        String(claimsData.claims.email ?? ""),
    },
  });

  try {
    const storeConfiguration = await getStoreConfiguration();
    const intervals = new Map(
      configuredSubscriptionIntervals(storeConfiguration).map((interval) => [
        interval.id,
        {
          weeks: INTERVAL_WEEKS[interval.id],
          discount: interval.discount,
        },
      ]),
    );
    const order = await prisma.$transaction(
      async (tx) => {
        let subtotal = 0;
        let subscriptionDiscount = 0;
        let subscription = false;
        const items: {
          productId: string;
          variantId: string;
          name: string;
          image: string;
          quantity: number;
          unitPrice: number;
          originalUnitPrice: number;
          subscriptionInterval: number | null;
          snapshot: Prisma.InputJsonValue;
        }[] = [];

        for (const raw of rawLines) {
          const quantity = Math.floor(Number(raw.quantity));
          const interval =
            intervals.get(raw.subscription) ?? intervals.get("one-time")!;
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
            throw new CheckoutError("invalid quantity");
          }
          const variant = await tx.productVariant.findUnique({
            where: {
              productId_externalId: {
                productId: String(raw.productId),
                externalId: String(raw.variantId),
              },
            },
            include: { product: true },
          });
          if (!variant?.active || !variant.product.active) {
            throw new CheckoutError("มีสินค้าในตะกร้าที่ไม่พร้อมขาย", 409);
          }

          const reserved = await tx.productVariant.updateMany({
            where: {
              id: variant.id,
              active: true,
              stockOnHand: { gte: quantity },
            },
            data: { stockOnHand: { decrement: quantity } },
          });
          if (reserved.count !== 1) {
            throw new CheckoutError(
              `"${variant.name}" มีสต็อกไม่เพียงพอ`,
              409,
            );
          }

          const productData = variant.product.data as {
            name?: string;
            image?: string;
          };
          const unitPrice = Math.round(variant.price * (1 - interval.discount));
          subtotal += variant.price * quantity;
          subscriptionDiscount +=
            (variant.price - unitPrice) * quantity;
          subscription ||= interval.weeks !== null;
          items.push({
            productId: variant.productId,
            variantId: variant.id,
            name: `${productData.name ?? variant.productId} ${variant.name}`,
            image: productData.image ?? "",
            quantity,
            unitPrice,
            originalUnitPrice: variant.price,
            subscriptionInterval: interval.weeks,
            snapshot: {
              product: productData,
              variant: {
                externalId: variant.externalId,
                name: variant.name,
                detail: variant.detail,
              },
            },
          });
        }

        const code = String(body.promoCode ?? "").trim().toUpperCase();
        let promoDiscount = 0;
        let promotion:
          | Awaited<ReturnType<typeof tx.promotion.findUnique>>
          | null = null;
        if (code) {
          promotion = await tx.promotion.findUnique({ where: { code } });
          const now = new Date();
          if (
            !promotion?.active ||
            (promotion.startsAt && promotion.startsAt > now) ||
            (promotion.endsAt && promotion.endsAt < now) ||
            (promotion.usageLimit !== null &&
              promotion.usageCount >= promotion.usageLimit)
          ) {
            throw new CheckoutError(`โค้ด "${code}" ใช้งานไม่ได้`, 422);
          }
          promoDiscount = promotionDiscount(
            promotion.data,
            subtotal - subscriptionDiscount,
          );
        }

        const discount = subscriptionDiscount + promoDiscount;
        const afterDiscount = subtotal - discount;
        const shipping =
          afterDiscount >= storeConfiguration.shipping.freeOver
            ? 0
            : storeConfiguration.shipping.fee;
        const total = afterDiscount + shipping;
        const orderNumber = `PT-${new Date()
          .toISOString()
          .slice(2, 10)
          .replaceAll("-", "")}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

        const created = await tx.order.create({
          data: {
            orderNumber,
            customerId: userId,
            subtotal,
            discount,
            promoCode: promotion?.code ?? null,
            shipping,
            total,
            subscription,
            delivery: {
              name,
              phone,
              address,
              note: String(delivery.note ?? "").trim() || null,
            },
            items: { create: items },
            statusHistory: {
              create: {
                status: "PENDING",
                actorId: userId,
                actorName: name,
                note: promotion
                  ? `สร้างคำสั่งซื้อ · ใช้โค้ด ${promotion.code}`
                  : "สร้างคำสั่งซื้อ",
              },
            },
          },
        });

        await tx.stockMovement.createMany({
          data: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: -item.quantity,
            movementType: "out",
            note: `Order ${orderNumber}`,
            createdBy: userId,
          })),
        });

        if (promotion) {
          await tx.promotion.update({
            where: { code: promotion.code },
            data: { usageCount: { increment: 1 } },
          });
          await tx.promotionRedemption.create({
            data: {
              promotionCode: promotion.code,
              orderId: created.id,
              customerId: userId,
              discountAmount: promoDiscount,
            },
          });
        }

        return tx.order.findUniqueOrThrow({
          where: { id: created.id },
          include: orderInclude,
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5_000,
        timeout: 10_000,
      },
    );
    return NextResponse.json(presentOrder(order), { status: 201 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return NextResponse.json(
        { error: "มีการสั่งซื้อพร้อมกัน กรุณาลองใหม่" },
        { status: 409 },
      );
    }
    console.error("checkout failed", error);
    return NextResponse.json({ error: "checkout failed" }, { status: 500 });
  }
}
