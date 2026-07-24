import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { parseIngredients, parseVariants, slugify } from "@/lib/product-parse";
import { asJsonInput, presentProduct, productError } from "@/lib/product-api";
import { prisma } from "@/lib/prisma";
import { requestAudit } from "@/lib/taxonomy-api";

const productInclude = {
  variants: {
    where: { active: true },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

/** Lists active products and their active variants from Prisma. */
export async function GET() {
  try {
    await requirePermission("product.read");
    const products = await prisma.product.findMany({
      where: { active: true },
      include: productInclude,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(products.map(presentProduct));
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "โหลดสินค้าไม่สำเร็จ" }, { status: 500 });
  }
}

/**
 * Creates a product, its variants, initial stock ledger entries, and an audit
 * event in one transaction. Subsequent stock changes must use the stock API.
 */
export async function POST(req: Request) {
  try {
    const auth = await requirePermission("product.create");
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const nameEn = String(body.nameEn ?? "").trim();
    const categoryId = String(body.category ?? "").trim();
    const lifeStageId = String(body.lifeStage ?? "").trim();
    const variants = parseVariants(body.variants);
    if (!name || !nameEn || !categoryId || !lifeStageId) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อสินค้า หมวดหมู่ และช่วงวัยให้ครบ" },
        { status: 422 },
      );
    }
    if (variants.length === 0) {
      return NextResponse.json(
        { error: "ต้องมีอย่างน้อย 1 ตัวเลือกสินค้า (variant)" },
        { status: 422 },
      );
    }
    const [category, lifeStage] = await Promise.all([
      prisma.productCategory.findFirst({
        where: { id: categoryId, active: true },
        select: { id: true },
      }),
      prisma.productLifeStage.findFirst({
        where: { id: lifeStageId, active: true },
        select: { id: true },
      }),
    ]);
    if (!category || !lifeStage) {
      return NextResponse.json(
        { error: "ไม่พบหมวดหมู่หรือช่วงวัยที่เลือก" },
        { status: 422 },
      );
    }
    const id = `p-${crypto.randomUUID()}`;
    const productData = {
      slug: slugify(nameEn, id),
      name,
      nameEn,
      brand: "PETTO",
      category: categoryId,
      lifeStage: lifeStageId,
      protein: String(body.protein ?? "").trim(),
      pricePerKg: Math.max(0, Number(body.pricePerKg) || 0),
      rating: 0,
      ratingCount: 0,
      image: String(body.image ?? ""),
      ingredients: parseIngredients(body.ingredients),
      guaranteedAnalysis: [],
      description: String(body.description ?? "").trim(),
      badge: body.badge || null,
      storefrontOptions: {
        sizeChoice: body.storefrontOptions?.sizeChoice !== false,
        subscriptionChoice: body.storefrontOptions?.subscriptionChoice !== false,
      },
    };
    const audit = requestAudit(req);
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          id,
          categoryId,
          lifeStageId,
          data: productData,
          variants: {
            create: variants.map((variant) => ({
              externalId: variant.id,
              name: variant.name,
              detail: variant.detail,
              price: variant.price,
              stockOnHand: variant.stock,
            })),
          },
        },
        include: productInclude,
      });
      const stocked = created.variants.filter((variant) => variant.stockOnHand > 0);
      if (stocked.length) {
        await tx.stockMovement.createMany({
          data: stocked.map((variant) => ({
            productId: created.id,
            variantId: variant.id,
            quantity: variant.stockOnHand,
            movementType: "INITIAL",
            note: "Initial stock from product creation",
            createdBy: auth.userId,
          })),
        });
      }
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "product.create",
          entityType: "Product",
          entityId: created.id,
          after: productData,
          ...audit,
        },
      });
      return created;
    });
    return NextResponse.json(presentProduct(product), { status: 201 });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "สร้างสินค้าไม่สำเร็จ" }, { status: 500 });
  }
}

/**
 * Soft-deletes multiple products so historical orders and stock movements keep
 * valid foreign-key references.
 */
export async function DELETE(req: Request) {
  try {
    const auth = await requirePermission("product.delete");
    const body = await req.json();
    const ids: string[] = Array.isArray(body.ids)
      ? [...new Set<string>(body.ids.map((id: unknown) => String(id)).filter(Boolean))]
      : [];
    if (!ids.length) {
      return NextResponse.json({ error: "ไม่ได้เลือกสินค้า" }, { status: 422 });
    }
    const audit = requestAudit(req);
    const result = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: ids }, active: true },
        select: { id: true, data: true },
      });
      await tx.productVariant.updateMany({
        where: { productId: { in: products.map(({ id }) => id) } },
        data: { active: false },
      });
      const updated = await tx.product.updateMany({
        where: { id: { in: products.map(({ id }) => id) } },
        data: { active: false },
      });
      if (products.length) {
        await tx.adminAuditLog.createMany({
          data: products.map((product) => ({
            actorId: auth.userId,
            action: "product.delete",
            entityType: "Product",
            entityId: product.id,
            before: asJsonInput(product.data),
            ipAddress: audit.ipAddress,
            userAgent: audit.userAgent,
          })),
        });
      }
      return updated;
    });
    return NextResponse.json({ ok: true, removed: result.count });
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "ลบสินค้าไม่สำเร็จ" }, { status: 500 });
  }
}
