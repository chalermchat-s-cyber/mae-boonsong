import type { CategoryDef, Product } from "@/app/products-data";
import { presentProduct } from "@/lib/product-api";
import { prisma } from "@/lib/prisma";

export type StorefrontCatalog = {
  products: Product[];
  categories: CategoryDef[];
};

/**
 * Single source of truth for the public catalogue and /api/products.
 * Only active products and active variants are exposed to the storefront.
 */
export async function getStorefrontCatalog(): Promise<StorefrontCatalog> {
  const [records, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        active: true,
        variants: { some: { active: true } },
      },
      include: {
        variants: {
          where: { active: true },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.productCategory.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, label: true, nameTh: true },
    }),
  ]);

  return {
    products: records.map(presentProduct),
    categories: categories.map((category) => ({
      id: category.id,
      label: category.label,
      th: category.nameTh,
    })),
  };
}
