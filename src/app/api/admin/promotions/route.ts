import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { parseUsageLimit, presentPromotion } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

function authError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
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
      ? codes.map((code) => String(code).toUpperCase())
      : [];
    await prisma.promotion.deleteMany({ where: { code: { in: wanted } } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authError(error);
  }
}
