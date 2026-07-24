import { NextResponse } from "next/server";

import { newId, store, today } from "@/lib/admin-store";
import type { AdminUser } from "@/app/admin/_data";

/** GET /api/admin/users — list every account in the system. */
export async function GET() {
  return NextResponse.json(store().users);
}

/** POST /api/admin/users — create an account (password-setup email is mocked). */
export async function POST(req: Request) {
  const body = await req.json();
  const user: AdminUser = {
    id: newId("u"),
    name: String(body.name ?? "").trim() || "ผู้ใช้ใหม่",
    email: String(body.email ?? "").trim() || "user@example.com",
    role: body.role === "owner" ? "staff" : (body.role ?? "staff"),
    status: body.status === "suspended" ? "suspended" : "active",
    provider: "email",
    lastLogin: "—",
    lastDevice: "ยังไม่เคยเข้าสู่ระบบ",
    joined: today(),
  };
  store().users.unshift(user);
  return NextResponse.json(user, { status: 201 });
}

/** DELETE /api/admin/users — bulk delete, body: { ids: string[] }. Owner rows are kept. */
export async function DELETE(req: Request) {
  const { ids } = await req.json();
  const wanted = new Set<string>(ids ?? []);
  const s = store();
  s.users = s.users.filter((u) => u.role === "owner" || !wanted.has(u.id));
  return NextResponse.json({ ok: true });
}
