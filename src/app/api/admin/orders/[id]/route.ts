import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import { ORDER_STATUS, type OrderStatus } from "@/app/admin/_data";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH /api/admin/orders/:id — change the order status. Body: { status, note? }.
 * Money-sensitive: the change is APPENDED to the order's statusLog (who/when/why)
 * — history is never rewritten.
 */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const order = store().orders.find((o) => o.id === id);
  if (!order) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  const status = body.status as OrderStatus;
  if (!ORDER_STATUS[status]) {
    return NextResponse.json({ error: "invalid status" }, { status: 400 });
  }
  if (status !== order.status) {
    order.status = status;
    order.statusLog.push({
      status,
      at: new Date().toISOString(),
      // TODO(auth): use the signed-in admin once real auth lands.
      by: "Anon Suphatphon",
      note: typeof body.note === "string" && body.note.trim() ? body.note.trim() : undefined,
    });
  }
  return NextResponse.json(order);
}

/** DELETE /api/admin/orders/:id */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  s.orders = s.orders.filter((o) => o.id !== id);
  return NextResponse.json({ ok: true });
}
