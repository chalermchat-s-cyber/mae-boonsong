import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

/** GET /api/admin/orders — list orders (with line items). */
export async function GET() {
  return NextResponse.json(store().orders);
}

/** DELETE /api/admin/orders — bulk delete, body: { ids: string[] }. */
export async function DELETE(req: Request) {
  const { ids } = await req.json();
  const wanted = new Set<string>(ids ?? []);
  const s = store();
  s.orders = s.orders.filter((o) => !wanted.has(o.id));
  return NextResponse.json({ ok: true });
}
