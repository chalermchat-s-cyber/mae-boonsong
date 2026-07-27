import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { parseUsageLimit, presentPromotion } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ code: string }> };

function authError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  return NextResponse.json(
    { error: "ดำเนินการกับโปรโมชันไม่สำเร็จ" },
    { status: 500 },
  );
}

function validLimit(value: string) {
  return /ไม่จำกัด/i.test(value) || /\d/.test(value);
}

export async function PATCH(req: Request, { params }: Params) {
  try {
    await requirePermission("promotion.manage");
    const { code } = await params;
    const body = await req.json();
    const existing = await prisma.promotion.findUnique({
      where: { code: code.toUpperCase() },
    });
    if (!existing) {
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }
    const limit =
      body.limit === undefined ? undefined : String(body.limit).trim();
    if (limit !== undefined && (!limit || !validLimit(limit))) {
      return NextResponse.json(
        { error: "จำนวนสิทธิ์ต้องเป็นตัวเลข หรือระบุว่าไม่จำกัด" },
        { status: 422 },
      );
    }
    const usageLimit =
      limit === undefined ? existing.usageLimit : parseUsageLimit(limit);
    if (usageLimit !== null && usageLimit < existing.usageCount) {
      return NextResponse.json(
        {
          error: `จำนวนสิทธิ์ต้องไม่น้อยกว่าจำนวนที่ใช้ไปแล้ว (${existing.usageCount})`,
        },
        { status: 422 },
      );
    }
    const oldData =
      existing.data && typeof existing.data === "object"
        ? (existing.data as Record<string, unknown>)
        : {};
    const data = {
      ...oldData,
      ...(typeof body.type === "string" && body.type.trim()
        ? { type: body.type.trim() }
        : {}),
      ...(typeof body.scope === "string" && body.scope.trim()
        ? { scope: body.scope.trim() }
        : {}),
      ...(limit
        ? { limit }
        : {}),
    };
    const promotion = await prisma.promotion.update({
      where: { code: existing.code },
      data: {
        data,
        ...(limit !== undefined ? { usageLimit } : {}),
        ...(body.active !== undefined ? { active: Boolean(body.active) } : {}),
      },
    });
    return NextResponse.json(presentPromotion(promotion));
  } catch (error) {
    return authError(error);
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  try {
    await requirePermission("promotion.manage");
    const { code } = await params;
    const normalized = code.toUpperCase();
    const promotion = await prisma.promotion.findUnique({
      where: { code: normalized },
      select: { usageCount: true, _count: { select: { redemptions: true } } },
    });
    if (!promotion) {
      return NextResponse.json({ error: "ไม่พบโปรโมชัน" }, { status: 404 });
    }
    if (promotion.usageCount > 0 || promotion._count.redemptions > 0) {
      return NextResponse.json(
        {
          error:
            "ลบโค้ดที่มีประวัติการใช้งานไม่ได้ กรุณาเปลี่ยนสถานะเป็น “ปิด”",
        },
        { status: 409 },
      );
    }
    await prisma.promotion.delete({ where: { code: normalized } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authError(error);
  }
}
