import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/admin/users/:id — update name/email/role/status. */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const user = store().users.find((u) => u.id === id);
  if (!user) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.name === "string" && body.name.trim()) user.name = body.name.trim();
  if (typeof body.email === "string" && body.email.trim()) user.email = body.email.trim();
  // The owner role can neither be granted nor revoked from this endpoint.
  if (body.role && body.role !== "owner" && user.role !== "owner") user.role = body.role;
  if (body.status && user.role !== "owner") user.status = body.status;
  return NextResponse.json(user);
}

/** DELETE /api/admin/users/:id — owner accounts cannot be deleted. */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  s.users = s.users.filter((u) => u.role === "owner" || u.id !== id);
  return NextResponse.json({ ok: true });
}
