import { config } from "dotenv";

config({ path: ".env.local" });
config();

const { prisma } = await import("../src/lib/prisma");

const [
  categories,
  lifeStages,
  products,
  variants,
  mediaAssets,
  roles,
  permissions,
  settings,
] = await Promise.all([
  prisma.productCategory.count(),
  prisma.productLifeStage.count(),
  prisma.product.count(),
  prisma.productVariant.count(),
  prisma.mediaAsset.count(),
  prisma.role.count(),
  prisma.permission.count(),
  prisma.storeSetting.count(),
]);

console.log({
  categories,
  lifeStages,
  products,
  variants,
  mediaAssets,
  roles,
  permissions,
  settings,
});

await prisma.$disconnect();
