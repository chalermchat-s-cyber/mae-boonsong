import { NextResponse } from "next/server";

import { orderInclude, presentOrder } from "@/lib/order-presenter";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

/** Lets the signed-in customer cancel their own pending (unpaid) order. */
export async function POST(_req: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) {
    return NextResponse.json({ error: "กรุณาเข้าสู่ระบบก่อน" }, { status: 401 });
  }

  const order = await prisma.order.findFirst({
    where: { orderNumber: id, customerId: userId },
    include: { items: true, payments: true, redemption: true },
  });
  if (!order) {
    return NextResponse.json({ error: "ไม่พบรายการสั่งซื้อ" }, { status: 404 });
  }
  if (order.status !== "PENDING") {
    return NextResponse.json(
      { error: "ยกเลิกได้เฉพาะคำสั่งซื้อที่รอชำระเงิน" },
      { status: 409 },
    );
  }

  const profile = await prisma.profile.findUnique({
    where: { id: userId },
    select: { displayName: true },
  });
  const actorName =
    profile?.displayName?.trim() ||
    String(data.claims?.email ?? "ลูกค้า");

  const updated = await prisma.$transaction(async (tx) => {
    for (const item of order.items) {
      await tx.productVariant.update({
        where: { id: item.variantId },
        data: { stockOnHand: { increment: item.quantity } },
      });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          movementType: "in",
          note: `Cancel ${order.orderNumber}`,
          createdBy: userId,
        },
      });
    }

    if (order.redemption) {
      await tx.promotion.updateMany({
        where: {
          code: order.redemption.promotionCode,
          usageCount: { gt: 0 },
        },
        data: { usageCount: { decrement: 1 } },
      });
    }

    for (const payment of order.payments) {
      if (payment.status === "SUBMITTED") {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "REJECTED",
            reviewNote: "ลูกค้ายกเลิกคำสั่งซื้อ",
          },
        });
      }
    }

    await tx.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "CANCELLED",
        actorId: userId,
        actorName,
        note: "ลูกค้ายกเลิกคำสั่งซื้อ",
      },
    });

    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: orderInclude,
    });
  });

  return NextResponse.json(presentOrder(updated));
}
