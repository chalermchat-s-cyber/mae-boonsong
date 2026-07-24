import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/admin/customers/:id — update name/email/subscriber. */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const customer = store().customers.find((c) => c.id === id);
  if (!customer) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.name === "string" && body.name.trim()) customer.name = body.name.trim();
  if (typeof body.email === "string" && body.email.trim()) customer.email = body.email.trim();
  if (body.subscriber !== undefined) customer.subscriber = Boolean(body.subscriber);
  return NextResponse.json(customer);
}

/** DELETE /api/admin/customers/:id */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  s.customers = s.customers.filter((c) => c.id !== id);
  return NextResponse.json({ ok: true });
}
