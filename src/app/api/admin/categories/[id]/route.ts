import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { requestAudit, taxonomyError } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

const present = (category: { id: string; label: string; nameTh: string }) => ({
  id: category.id,
  label: category.label,
  th: category.nameTh,
});

/**
 * PATCH /api/admin/categories/:id
 * Renames a category while preserving its identifier and product relations.
 */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.productCategory.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบหมวดหมู่" }, { status: 404 });
    }
    const nameTh =
      typeof body.th === "string" ? body.th.trim() : existing.nameTh;
    const label =
      typeof body.label === "string"
        ? body.label.trim()
        : typeof body.th === "string"
          ? body.th.trim()
          : existing.label;
    if (!nameTh || !label) {
      return NextResponse.json({ error: "ชื่อหมวดหมู่ห้ามว่าง" }, { status: 422 });
    }
    if (nameTh.length > 100 || label.length > 100) {
      return NextResponse.json({ error: "ชื่อต้องไม่เกิน 100 ตัวอักษร" }, { status: 422 });
    }
    const duplicate = await prisma.productCategory.findFirst({
      where: {
        id: { not: id },
        OR: [
          { nameTh: { equals: nameTh, mode: "insensitive" } },
          { label: { equals: label, mode: "insensitive" } },
        ],
      },
      select: { id: true },
    });
    if (duplicate) {
      return NextResponse.json({ error: "มีหมวดหมู่นี้อยู่แล้ว" }, { status: 409 });
    }
    const audit = requestAudit(req);
    const category = await prisma.$transaction(async (tx) => {
      const updated = await tx.productCategory.update({
        where: { id },
        data: { nameTh, label },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.category.update",
          entityType: "ProductCategory",
          entityId: id,
          before: present(existing),
          after: present(updated),
          ...audit,
        },
      });
      return updated;
    });
    return NextResponse.json(present(category));
  } catch (error) {
    return taxonomyError(error);
  }
}

/**
 * DELETE /api/admin/categories/:id
 * Deletes a category only when no products reference it, preventing products
 * from losing their category unintentionally.
 */
export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const { id } = await params;
    const existing = await prisma.productCategory.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบหมวดหมู่" }, { status: 404 });
    }
    if (existing._count.products > 0) {
      return NextResponse.json(
        {
          error: `มีสินค้า ${existing._count.products} รายการใช้หมวดนี้อยู่ — ย้ายหมวดสินค้าก่อนลบ`,
          count: existing._count.products,
        },
        { status: 409 },
      );
    }
    const audit = requestAudit(req);
    await prisma.$transaction(async (tx) => {
      await tx.productCategory.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.category.delete",
          entityType: "ProductCategory",
          entityId: id,
          before: present(existing),
          ...audit,
        },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return taxonomyError(error);
  }
}
