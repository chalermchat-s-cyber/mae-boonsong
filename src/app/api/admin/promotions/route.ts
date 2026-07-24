import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import type { Promo } from "@/app/admin/_data";

/** GET /api/admin/promotions — list promo codes. */
export async function GET() {
  return NextResponse.json(store().promos);
}

/** POST /api/admin/promotions — create a promo code. */
export async function POST(req: Request) {
  const body = await req.json();
  const s = store();
  const code =
    String(body.code ?? "").trim().toUpperCase() || `PETTO${s.promos.length + 1}`;
  if (s.promos.some((p) => p.code === code)) {
    return NextResponse.json({ error: "code already exists" }, { status: 409 });
  }
  const promo: Promo = {
    code,
    type: String(body.type ?? "").trim() || "ลด 10%",
    scope: String(body.scope ?? "").trim() || "ทุกออเดอร์",
    used: 0,
    limit: String(body.limit ?? "").trim() || "ไม่จำกัด",
    active: body.active !== false,
  };
  s.promos.unshift(promo);
  return NextResponse.json(promo, { status: 201 });
}

/** DELETE /api/admin/promotions — bulk delete, body: { codes: string[] }. */
export async function DELETE(req: Request) {
  const { codes } = await req.json();
  const wanted = new Set<string>(codes ?? []);
  const s = store();
  s.promos = s.promos.filter((p) => !wanted.has(p.code));
  return NextResponse.json({ ok: true });
}
