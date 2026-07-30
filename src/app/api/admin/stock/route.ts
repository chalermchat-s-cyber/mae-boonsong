import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requirePermission("stock.read");
    const variants = await prisma.productVariant.findMany({
      where: { active: true, product: { active: true } },
      include: { product: true, _count: { select: { movements: true } } },
      orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    });
    return NextResponse.json(
      variants.map((variant) => {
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
      }),
    );
  } catch (error) {
    if (error instanceof AuthorizationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    throw error;
  }
}
