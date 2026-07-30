import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import {
  requestAudit,
  slugifyTaxonomy,
  taxonomyError,
} from "@/lib/taxonomy-api";

const present = (stage: { id: string; nameTh: string }) => ({
  id: stage.id,
  th: stage.nameTh,
});

/**
 * GET /api/admin/life-stages
 * Lists active life stages for the taxonomy page, filters, and product forms.
 */
export async function GET() {
  try {
    await requirePermission("taxonomy.read");
    const stages = await prisma.productLifeStage.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, nameTh: true },
    });
    return NextResponse.json(stages.map(present));
  } catch (error) {
    return taxonomyError(error);
  }
}

/**
 * POST /api/admin/life-stages
 * Creates a life stage at the end of the display order and records the actor
 * and request metadata in the audit log.
 */
export async function POST(req: Request) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const body = await req.json();
    const nameTh = String(body.th ?? "").trim();
    if (!nameTh) {
      return NextResponse.json({ error: "กรุณากรอกชื่อช่วงวัย" }, { status: 422 });
    }
    if (nameTh.length > 100) {
      return NextResponse.json({ error: "ชื่อต้องไม่เกิน 100 ตัวอักษร" }, { status: 422 });
    }
    if (
      await prisma.productLifeStage.findFirst({
        where: { nameTh: { equals: nameTh, mode: "insensitive" } },
        select: { id: true },
      })
    ) {
      return NextResponse.json({ error: "มีช่วงวัยนี้อยู่แล้ว" }, { status: 409 });
    }
    const highest = await prisma.productLifeStage.aggregate({
      _max: { sortOrder: true },
    });
    const requestedId =
      typeof body.id === "string" && body.id.trim() ? body.id : nameTh;
    const baseId = slugifyTaxonomy(requestedId, "stage");
    const id = (await prisma.productLifeStage.findUnique({ where: { id: baseId } }))
      ? `${baseId}-${crypto.randomUUID().slice(0, 6)}`
      : baseId;
    const audit = requestAudit(req);
    const stage = await prisma.$transaction(async (tx) => {
      const created = await tx.productLifeStage.create({
        data: {
          id,
          nameTh,
          sortOrder: (highest._max.sortOrder ?? -1) + 1,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.life_stage.create",
          entityType: "ProductLifeStage",
          entityId: created.id,
          after: present(created),
          ...audit,
        },
      });
      return created;
    });
    return NextResponse.json(present(stage), { status: 201 });
  } catch (error) {
    return taxonomyError(error);
  }
}
