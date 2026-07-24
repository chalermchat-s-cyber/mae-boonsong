import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { parseIngredients, parseVariants, slugify } from "@/lib/product-parse";
import { asJsonInput, presentProduct, productError } from "@/lib/product-api";
import { prisma } from "@/lib/prisma";
import { requestAudit } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

const productInclude = {
  variants: {
    where: { active: true },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

/**
 * Updates product content and variant metadata. Existing variant stock is
 * preserved; all inventory adjustments must go through the stock ledger API.
 */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("product.update");
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.product.findFirst({
      where: { id, active: true },
      include: productInclude,
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }
    const oldData =
      existing.data && typeof existing.data === "object"
        ? (existing.data as Record<string, unknown>)
        : {};
    const name = String(body.name ?? oldData.name ?? "").trim();
    const nameEn = String(body.nameEn ?? oldData.nameEn ?? "").trim();
    const categoryId = String(body.category ?? existing.categoryId ?? "").trim();
    const lifeStageId = String(body.lifeStage ?? existing.lifeStageId ?? "").trim();
    const variants =
      body.variants === undefined
        ? existing.variants.map((variant) => ({
            id: variant.externalId,
            name: variant.name,
            detail: variant.detail ?? undefined,
            price: variant.price,
            stock: variant.stockOnHand,
          }))
        : parseVariants(body.variants);
    if (!name || !nameEn || !categoryId || !lifeStageId || !variants.length) {
      return NextResponse.json(
        { error: "ข้อมูลสินค้าไม่ครบหรือตัวเลือกสินค้าเป็นค่าว่าง" },
        { status: 422 },
      );
    }
    const [category, lifeStage] = await Promise.all([
      prisma.productCategory.findFirst({ where: { id: categoryId, active: true } }),
      prisma.productLifeStage.findFirst({ where: { id: lifeStageId, active: true } }),
    ]);
    if (!category || !lifeStage) {
      return NextResponse.json({ error: "ไม่พบหมวดหมู่หรือช่วงวัยที่เลือก" }, { status: 422 });
    }
    const nextData = {
      ...oldData,
      slug: slugify(nameEn, id),
      name,
      nameEn,
      category: categoryId,
      lifeStage: lifeStageId,
      pricePerKg: Math.max(0, Number(body.pricePerKg ?? oldData.pricePerKg) || 0),
      badge: body.badge === undefined ? (oldData.badge ?? null) : (body.badge || null),
      image: body.image === undefined ? String(oldData.image ?? "") : String(body.image ?? ""),
      protein: body.protein === undefined ? String(oldData.protein ?? "") : String(body.protein ?? "").trim(),
      description:
        body.description === undefined
          ? String(oldData.description ?? "")
          : String(body.description ?? "").trim(),
      ingredients:
        body.ingredients === undefined
          ? (Array.isArray(oldData.ingredients) ? oldData.ingredients.map(String) : [])
          : parseIngredients(body.ingredients),
      storefrontOptions:
        body.storefrontOptions === undefined
          ? (oldData.storefrontOptions &&
              typeof oldData.storefrontOptions === "object"
              ? oldData.storefrontOptions
              : { sizeChoice: true, subscriptionChoice: true })
          : {
              sizeChoice: Boolean(body.storefrontOptions.sizeChoice),
              subscriptionChoice: Boolean(body.storefrontOptions.subscriptionChoice),
            },
    };
    const oldByExternalId = new Map(
      existing.variants.map((variant) => [variant.externalId, variant]),
    );
    const requestedIds = new Set(variants.map((variant) => variant.id));
    const removed = existing.variants.filter(
      (variant) => !requestedIds.has(variant.externalId),
    );
    if (
      removed.some(
        (variant) =>
          variant.stockOnHand > 0,
      )
    ) {
      return NextResponse.json(
        { error: "ตัวเลือกที่จะลบยังมีสต๊อก กรุณาปรับสต๊อกเป็น 0 ก่อน" },
        { status: 409 },
      );
    }
    const audit = requestAudit(req);
    const product = await prisma.$transaction(async (tx) => {
      for (const variant of variants) {
        const current = oldByExternalId.get(variant.id);
        if (current) {
          await tx.productVariant.update({
            where: { id: current.id },
            data: {
              name: variant.name,
              detail: variant.detail,
              price: variant.price,
              active: true,
            },
          });
        } else {
          const created = await tx.productVariant.create({
            data: {
              productId: id,
              externalId: variant.id,
              name: variant.name,
              detail: variant.detail,
              price: variant.price,
              stockOnHand: variant.stock,
            },
          });
          if (variant.stock > 0) {
            await tx.stockMovement.create({
              data: {
                productId: id,
                variantId: created.id,
                quantity: variant.stock,
                movementType: "INITIAL",
                note: "Initial stock from variant creation",
                createdBy: auth.userId,
              },
            });
          }
        }
      }
      if (removed.length) {
        await tx.productVariant.updateMany({
          where: { id: { in: removed.map(({ id: variantId }) => variantId) } },
          data: { active: false },
        });
      }
      const updated = await tx.product.update({
        where: { id },
        data: { categoryId, lifeStageId, data: asJsonInput(nextData) },
        include: productInclude,
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "product.update",
          entityType: "Product",
          entityId: id,
          before: asJsonInput(existing.data),
          after: asJsonInput(nextData),
          ...audit,
        },
      });
      return updated;
    });
    return NextResponse.json(presentProduct(product));
  } catch (error) {
    return productError(error) ?? NextResponse.json({ error: "แก้ไขสินค้าไม่สำเร็จ" }, { status: 500 });
  }
}

/** Soft-deletes one product while preserving historical references. */
export async function DELETE(req: Request, { params }: Params) {
  const { id } = await params;
  return DELETE_MANY(
    new Request(req.url, {
      method: "DELETE",
      headers: req.headers,
      body: JSON.stringify({ ids: [id] }),
    }),
  );
}

async function DELETE_MANY(req: Request) {
  const { DELETE } = await import("../route");
  return DELETE(req);
}
