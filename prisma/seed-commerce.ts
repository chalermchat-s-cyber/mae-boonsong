import { config } from "dotenv";

import { PROMOS } from "../src/app/admin/_data";
import {
  CATEGORIES,
  LIFE_STAGES,
  PRODUCTS,
} from "../src/app/products-data";
import {
  DEFAULT_PAYMENT_SETTINGS,
  parseUsageLimit,
} from "../src/lib/commerce-settings";
import { STOREFRONT_SETTINGS } from "../src/app/admin/_data";

config({ path: ".env.local" });
config();

const { prisma } = await import("../src/lib/prisma");

for (const [sortOrder, category] of CATEGORIES.entries()) {
  await prisma.productCategory.upsert({
    where: { id: category.id },
    create: {
      id: category.id,
      label: category.label,
      nameTh: category.th,
      sortOrder,
    },
    update: {
      label: category.label,
      nameTh: category.th,
      sortOrder,
      active: true,
    },
  });
}

for (const [sortOrder, lifeStage] of LIFE_STAGES.entries()) {
  await prisma.productLifeStage.upsert({
    where: { id: lifeStage.id },
    create: { id: lifeStage.id, nameTh: lifeStage.th, sortOrder },
    update: { nameTh: lifeStage.th, sortOrder, active: true },
  });
}

for (const product of PRODUCTS) {
  const { variants, ...catalogData } = product;
  const data = JSON.parse(JSON.stringify(catalogData));
  await prisma.product.upsert({
    where: { id: product.id },
    create: {
      id: product.id,
      categoryId: product.category,
      lifeStageId: product.lifeStage,
      data,
      active: true,
    },
    update: {
      categoryId: product.category,
      lifeStageId: product.lifeStage,
      data,
      active: true,
    },
  });
  for (const variant of variants) {
    await prisma.productVariant.upsert({
      where: {
        productId_externalId: {
          productId: product.id,
          externalId: variant.id,
        },
      },
      create: {
        productId: product.id,
        externalId: variant.id,
        name: variant.name,
        detail: variant.detail,
        price: variant.price,
        stockOnHand: variant.stock,
      },
      update: {
        name: variant.name,
        detail: variant.detail,
        price: variant.price,
        active: true,
      },
    });
  }

  const path = product.image.replace(/^\/+/, "");
  await prisma.mediaAsset.upsert({
    where: { bucket_path: { bucket: "public", path } },
    create: {
      bucket: "public",
      path,
      name: path.split("/").at(-1) ?? product.id,
      mimeType: "image/png",
      sizeBytes: 0,
      source: "CATALOG",
      altText: product.name,
    },
    update: {
      name: path.split("/").at(-1) ?? product.id,
      altText: product.name,
      source: "CATALOG",
    },
  });
}

for (const promo of PROMOS) {
  await prisma.promotion.upsert({
    where: { code: promo.code },
    create: {
      code: promo.code,
      data: { type: promo.type, scope: promo.scope, limit: promo.limit },
      active: promo.active,
      usageCount: promo.used,
      usageLimit: parseUsageLimit(promo.limit),
    },
    update: {
      data: { type: promo.type, scope: promo.scope, limit: promo.limit },
      active: promo.active,
      usageLimit: parseUsageLimit(promo.limit),
    },
  });
}

await prisma.storeSetting.upsert({
  where: { key: "payment_public" },
  create: { key: "payment_public", value: DEFAULT_PAYMENT_SETTINGS },
  update: {},
});

await prisma.storeSetting.upsert({
  where: { key: "storefront_sections" },
  create: { key: "storefront_sections", value: STOREFRONT_SETTINGS },
  update: {},
});

console.log(
  `Seeded ${CATEGORIES.length} categories, ${LIFE_STAGES.length} life stages, ${PRODUCTS.length} products, ${PRODUCTS.reduce((sum, product) => sum + product.variants.length, 0)} variants, catalog media, payment settings and promotions`,
);
await prisma.$disconnect();
