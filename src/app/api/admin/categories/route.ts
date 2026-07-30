import { NextResponse } from "next/server";

import { requirePermission } from "@/lib/auth/authorization";
import { prisma } from "@/lib/prisma";
import {
  requestAudit,
  slugifyTaxonomy,
  taxonomyError,
} from "@/lib/taxonomy-api";

const present = (category: { id: string; label: string; nameTh: string }) => ({
  id: category.id,
  label: category.label,
  th: category.nameTh,
});

/**
 * GET /api/admin/categories
 * Lists active categories for the taxonomy page and product form options.
 */
export async function GET() {
  try {
    await requirePermission("taxonomy.read");
    const categories = await prisma.productCategory.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      select: { id: true, label: true, nameTh: true },
    });
    return NextResponse.json(categories.map(present));
  } catch (error) {
    return taxonomyError(error);
  }
}

/**
 * POST /api/admin/categories
 * Creates a category at the end of the display order and records an audit log.
 * Requires the `taxonomy.manage` permission.
 */
export async function POST(req: Request) {
  try {
    const auth = await requirePermission("taxonomy.manage");
    const body = await req.json();
    const nameTh = String(body.th ?? "").trim();
    const label = String(body.label ?? "").trim();
    if (!nameTh || !label) {
      return NextResponse.json(
        { error: "กรุณากรอกชื่อหมวดภาษาไทยและภาษาอังกฤษ" },
        { status: 422 },
      );
    }
    if (nameTh.length > 100 || label.length > 100) {
      return NextResponse.json({ error: "ชื่อต้องไม่เกิน 100 ตัวอักษร" }, { status: 422 });
    }
    const duplicate = await prisma.productCategory.findFirst({
      where: {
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
    const highest = await prisma.productCategory.aggregate({
      _max: { sortOrder: true },
    });
    const baseId = slugifyTaxonomy(label, "cat");
    const id = (await prisma.productCategory.findUnique({ where: { id: baseId } }))
      ? `${baseId}-${crypto.randomUUID().slice(0, 6)}`
      : baseId;
    const audit = requestAudit(req);
    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.productCategory.create({
        data: {
          id,
          label,
          nameTh,
          sortOrder: (highest._max.sortOrder ?? -1) + 1,
        },
      });
      await tx.adminAuditLog.create({
        data: {
          actorId: auth.userId,
          action: "taxonomy.category.create",
          entityType: "ProductCategory",
          entityId: created.id,
          after: { id: created.id, label: created.label, th: created.nameTh },
          ...audit,
        },
      });
      return created;
    });
    return NextResponse.json(present(category), { status: 201 });
  } catch (error) {
    return taxonomyError(error);
  }
}
