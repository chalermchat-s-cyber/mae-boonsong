import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ code: string }> };

/** PATCH /api/admin/promotions/:code — update type/scope/limit/active. */
export async function PATCH(req: Request, { params }: Params) {
  const { code } = await params;
  const body = await req.json();
  const promo = store().promos.find((p) => p.code === code);
  if (!promo) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.type === "string" && body.type.trim()) promo.type = body.type.trim();
  if (typeof body.scope === "string" && body.scope.trim()) promo.scope = body.scope.trim();
  if (typeof body.limit === "string" && body.limit.trim()) promo.limit = body.limit.trim();
  if (body.active !== undefined) promo.active = Boolean(body.active);
  return NextResponse.json(promo);
}

/** DELETE /api/admin/promotions/:code */
export async function DELETE(_req: Request, { params }: Params) {
  const { code } = await params;
  const s = store();
  s.promos = s.promos.filter((p) => p.code !== code);
  return NextResponse.json({ ok: true });
}
