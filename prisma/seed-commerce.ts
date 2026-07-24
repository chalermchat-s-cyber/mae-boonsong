import { config } from "dotenv";

import { PROMOS } from "../src/app/admin/_data";
import { PRODUCTS } from "../src/app/products-data";
import {
  DEFAULT_PAYMENT_SETTINGS,
  parseUsageLimit,
} from "../src/lib/commerce-settings";

config({ path: ".env.local" });
config();

const { prisma } = await import("../src/lib/prisma");

for (const product of PRODUCTS) {
  const { variants, ...catalogData } = product;
  const data = JSON.parse(JSON.stringify(catalogData));
  await prisma.product.upsert({
    where: { id: product.id },
    create: { id: product.id, data, active: true },
    update: { data, active: true },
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

console.log(
  `Seeded ${PRODUCTS.length} products, ${PRODUCTS.reduce((sum, product) => sum + product.variants.length, 0)} variants, payment settings and promotions`,
);
await prisma.$disconnect();
