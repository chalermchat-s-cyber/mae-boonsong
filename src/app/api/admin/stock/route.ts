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

export async function GET() {
  try {
    await requirePermission("stock.read");
    return NextResponse.json(await stockRows());
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}

/** Soft-deletes selected SKU rows; deactivates the product when no variants remain. */
export async function DELETE(req: Request) {
  try {
    await requirePermission("product.delete");
    const body = await req.json();
    const keys = Array.isArray(body.keys)
      ? [...new Set<string>(body.keys.map(String).filter(Boolean))]
      : [];
    if (!keys.length) {
      return NextResponse.json({ error: "ไม่ได้เลือกรายการ" }, { status: 422 });
    }
    if (keys.length > 100) {
      return NextResponse.json({ error: "เลือกรายการมากเกินไป" }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const touchedProducts = new Set<string>();

      for (const key of keys) {
        const parsed = splitKey(key);
        if (!parsed) throw new Error("invalid key");
        const variant = await tx.productVariant.findFirst({
          where: {
            productId: parsed.productId,
            externalId: parsed.externalId,
            active: true,
            product: { active: true },
          },
        });
        if (!variant) continue;
        if (variant.stockOnHand > 0) {
          throw new Error("has stock");
        }
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { active: false },
        });
        touchedProducts.add(variant.productId);
      }

      for (const productId of touchedProducts) {
        const remaining = await tx.productVariant.count({
          where: { productId, active: true },
        });
        if (remaining === 0) {
          await tx.product.update({
            where: { id: productId },
            data: { active: false },
          });
        }
      }
    });

    return NextResponse.json(await stockRows());
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof Error && error.message === "has stock") {
      return NextResponse.json(
        { error: "ตัวเลือกที่จะลบยังมีสต๊อก กรุณาปรับสต๊อกเป็น 0 ก่อน" },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "ลบรายการไม่สำเร็จ" }, { status: 500 });
  }
}
