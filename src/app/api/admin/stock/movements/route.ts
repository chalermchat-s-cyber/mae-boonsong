import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

function splitKey(key: string) {
  const separator = key.lastIndexOf("__");
  return separator > 0
    ? { productId: key.slice(0, separator), externalId: key.slice(separator + 2) }
    : null;
}

async function stockRows() {
  const variants = await prisma.productVariant.findMany({
    where: { active: true, product: { active: true } },
    include: { product: true, _count: { select: { movements: true } } },
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
  });
  return variants.map((variant) => {
    const data = variant.product.data as {
      name?: string;
      nameEn?: string;
      image?: string;
      category?: string;
    };
    return {
      key: `${variant.productId}__${variant.externalId}`,
      productName: data.name ?? variant.productId,
      productNameEn: data.nameEn ?? "",
      image: data.image ?? "",
      category: data.category ?? "",
      variantName: variant.name,
      variantDetail: variant.detail ?? undefined,
      price: variant.price,
      stock: variant.stockOnHand,
      movementCount: variant._count.movements,
    };
  });
}

export async function GET(req: Request) {
  try {
    await requirePermission("stock.read");
    const key = new URL(req.url).searchParams.get("key");
    const parsed = key ? splitKey(key) : null;
    if (!key || !parsed) {
      return NextResponse.json({ error: "key is required" }, { status: 400 });
    }
    const variant = await prisma.productVariant.findUnique({
      where: { productId_externalId: parsed },
    });
    if (!variant) return NextResponse.json({ error: "not found" }, { status: 404 });
    const movements = await prisma.stockMovement.findMany({
      where: { variantId: variant.id },
      include: { actor: { select: { displayName: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(
      movements.map((movement) => ({
        id: movement.id.toString(),
        key,
        type: movement.movementType,
        qty: movement.quantity,
        note: movement.note,
        by: movement.actor?.displayName ?? "System",
        at: movement.createdAt.toISOString(),
      })),
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requirePermission("stock.adjust");
    const body = await req.json();
    const type = String(body.type);
    const rawQty = Number(body.qty);
    const qty = Math.floor(rawQty);
    const keys = Array.isArray(body.keys)
      ? [...new Set<string>(body.keys.map(String).filter(Boolean))]
      : [];
    const invalidQuantity =
      !Number.isFinite(rawQty) ||
      !Number.isInteger(rawQty) ||
      (type === "count" ? qty < 0 : qty <= 0);
    if (
      !["in", "out", "count"].includes(type) ||
      invalidQuantity ||
      keys.length === 0 ||
      keys.length > 100
    ) {
      return NextResponse.json({ error: "invalid movement" }, { status: 400 });
    }
    await prisma.$transaction(async (tx) => {
      for (const key of keys) {
        const parsed = splitKey(key);
        if (!parsed) throw new Error(`invalid key: ${key}`);
        const variant = await tx.productVariant.findUniqueOrThrow({
          where: { productId_externalId: parsed },
        });
        const delta =
          type === "count"
            ? qty - variant.stockOnHand
            : type === "in"
              ? qty
              : -qty;
        if (variant.stockOnHand + delta < 0) {
          throw new Error(`insufficient stock: ${key}`);
        }
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stockOnHand: { increment: delta } },
        });
        if (delta !== 0) {
          await tx.stockMovement.create({
            data: {
              productId: variant.productId,
              variantId: variant.id,
              quantity: delta,
              movementType: type,
              note: String(body.note ?? "").trim() || "—",
              createdBy: auth.userId,
            },
          });
        }
      }
    });
    return NextResponse.json(await stockRows());
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "stock update failed" },
      { status: 409 },
    );
  }
}
