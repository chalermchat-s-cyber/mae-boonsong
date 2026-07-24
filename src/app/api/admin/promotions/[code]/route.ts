import { NextResponse } from "next/server";

import { AuthorizationError, requirePermission } from "@/lib/auth/authorization";
import { parseUsageLimit, presentPromotion } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ code: string }> };

function authError(error: unknown) {
  if (error instanceof AuthorizationError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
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
      ...(typeof body.limit === "string" && body.limit.trim()
        ? { limit: body.limit.trim() }
        : {}),
    };
    const promotion = await prisma.promotion.update({
      where: { code: existing.code },
      data: {
        data,
        ...(body.limit !== undefined
          ? { usageLimit: parseUsageLimit(body.limit) }
          : {}),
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
    await prisma.promotion.deleteMany({
      where: { code: code.toUpperCase() },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return authError(error);
  }
}
