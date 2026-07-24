import { NextResponse } from "next/server";

import { newId, store, today } from "@/lib/admin-store";
import type { Customer } from "@/app/admin/_data";

/** GET /api/admin/customers — list customers. */
export async function GET() {
  return NextResponse.json(store().customers);
}

/** POST /api/admin/customers — create a customer. */
export async function POST(req: Request) {
  const body = await req.json();
  const customer: Customer = {
    id: newId("c"),
    name: String(body.name ?? "").trim() || "ลูกค้าใหม่",
    email: String(body.email ?? "").trim() || "customer@example.com",
    orders: 0,
    spent: 0,
    subscriber: Boolean(body.subscriber),
    joined: today(),
    provider: "email",
    lastLogin: "—",
    lastDevice: "ยังไม่เคยเข้าสู่ระบบ",
  };
  store().customers.unshift(customer);
  return NextResponse.json(customer, { status: 201 });
}

/** DELETE /api/admin/customers — bulk delete, body: { ids: string[] }. */
export async function DELETE(req: Request) {
  const { ids } = await req.json();
  const wanted = new Set<string>(ids ?? []);
  const s = store();
  s.customers = s.customers.filter((c) => !wanted.has(c.id));
  return NextResponse.json({ ok: true });
}
