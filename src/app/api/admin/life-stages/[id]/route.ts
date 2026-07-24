import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import { requestAudit, taxonomyError } from "@/lib/taxonomy-api";

type Params = { params: Promise<{ id: string }> };

const present = (stage: { id: string; nameTh: string }) => ({
  id: stage.id,
  th: stage.nameTh,
});

/**
 * PATCH /api/admin/life-stages/:id
 * Renames a life stage while preserving the identifier referenced by products.
 */
export async function PATCH(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const { id } = await params;
    const body = await req.json();
    const existing = await prisma.productLifeStage.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบช่วงวัย" }, { status: 404 });
    }
    const nameTh =
      typeof body.th === "string" ? body.th.trim() : existing.nameTh;
    if (!nameTh) {
      return NextResponse.json({ error: "ชื่อช่วงวัยห้ามว่าง" }, { status: 422 });
    }
    if (nameTh.length > 100) {
      return NextResponse.json({ error: "ชื่อต้องไม่เกิน 100 ตัวอักษร" }, { status: 422 });
    }
    if (
      await prisma.productLifeStage.findFirst({
        where: {
          id: { not: id },
          nameTh: { equals: nameTh, mode: "insensitive" },
        },
        select: { id: true },
      })
    ) {
      return NextResponse.json({ error: "มีช่วงวัยนี้อยู่แล้ว" }, { status: 409 });
    }
    const audit = requestAudit(req);
    const stage = await prisma.$transaction(async (tx) => {
      const updated = await tx.productLifeStage.update({
        where: { id },
        data: { nameTh },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.life_stage.update",
          entityType: "ProductLifeStage",
          entityId: id,
          before: present(existing),
          after: present(updated),
          ...audit,
        },
      });
      return updated;
    });
    return NextResponse.json(present(stage));
  } catch (error) {
    return taxonomyError(error);
  }
}

/**
 * DELETE /api/admin/life-stages/:id
 * Deletes a life stage only when no products reference it. Otherwise, the API
 * returns HTTP 409 with the number of affected products.
 */
export async function DELETE(req: Request, { params }: Params) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const { id } = await params;
    const existing = await prisma.productLifeStage.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบช่วงวัย" }, { status: 404 });
    }
    if (existing._count.products > 0) {
      return NextResponse.json(
        {
          error: `มีสินค้า ${existing._count.products} รายการใช้ช่วงวัยนี้อยู่ — ย้ายช่วงวัยก่อนลบ`,
          count: existing._count.products,
        },
        { status: 409 },
      );
    }
    const audit = requestAudit(req);
    await prisma.$transaction(async (tx) => {
      await tx.productLifeStage.delete({ where: { id } });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.life_stage.delete",
          entityType: "ProductLifeStage",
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
