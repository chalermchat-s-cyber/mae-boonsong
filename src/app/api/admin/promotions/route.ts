import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { parseUsageLimit, presentPromotion } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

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

export async function GET() {
  try {
    await requirePermission("promotion.read");
    const promotions = await prisma.promotion.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(promotions.map(presentPromotion));
  } catch (error) {
    return authError(error);
  }
}

export async function POST(req: Request) {
  try {
    await requirePermission("promotion.manage");
    const body = await req.json();
    const code = String(body.code ?? "").trim().toUpperCase();
    if (!code || !/^[A-Z0-9_-]{3,32}$/.test(code)) {
      return NextResponse.json({ error: "invalid promo code" }, { status: 422 });
    }
    if (await prisma.promotion.findUnique({ where: { code } })) {
      return NextResponse.json({ error: "code already exists" }, { status: 409 });
    }
    const type = String(body.type ?? "").trim() || "ลด 10%";
    const scope = String(body.scope ?? "").trim() || "ทุกออเดอร์";
    const limit = String(body.limit ?? "").trim() || "ไม่จำกัด";
    if (!validLimit(limit)) {
      return NextResponse.json(
        { error: "จำนวนสิทธิ์ต้องเป็นตัวเลข หรือระบุว่าไม่จำกัด" },
        { status: 422 },
      );
    }
    const promotion = await prisma.promotion.create({
      data: {
        code,
        data: { type, scope, limit },
        usageLimit: parseUsageLimit(body.usageLimit ?? limit),
        active: body.active !== false,
      },
    });
    return NextResponse.json(presentPromotion(promotion), { status: 201 });
  } catch (error) {
    return authError(error);
  }
}

export async function DELETE(req: Request) {
  try {
    await requirePermission("promotion.manage");
    const { codes } = await req.json();
    const wanted = Array.isArray(codes)
      ? [...new Set<string>(
          codes
            .map((code) => String(code).trim().toUpperCase())
            .filter(Boolean),
        )]
      : [];
    if (!wanted.length) {
      return NextResponse.json({ error: "ไม่ได้เลือกโปรโมชัน" }, { status: 422 });
    }
    const used = await prisma.promotion.findMany({
      where: {
        code: { in: wanted },
        OR: [{ usageCount: { gt: 0 } }, { redemptions: { some: {} } }],
      },
      select: { code: true },
    });
    if (used.length) {
      return NextResponse.json(
        {
          error: `ลบไม่ได้ เนื่องจากโค้ด ${used.map(({ code }) => code).join(", ")} มีประวัติการใช้งานแล้ว แนะนำให้แก้ไขสถานะเป็น “ปิด”`,
        },
        { status: 409 },
      );
    }
    const result = await prisma.promotion.deleteMany({
      where: { code: { in: wanted } },
    });
    return NextResponse.json({ ok: true, deleted: result.count });
  } catch (error) {
    return authError(error);
  }
}
