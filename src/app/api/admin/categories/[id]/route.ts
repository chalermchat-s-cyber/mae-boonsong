import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/admin/categories/:id — rename (th / label). The id never changes. */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const category = store().categories.find((c) => c.id === id);
  if (!category) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.th === "string" && body.th.trim()) category.th = body.th.trim();
  if (typeof body.label === "string" && body.label.trim()) category.label = body.label.trim();
  return NextResponse.json(category);
}

/** DELETE /api/admin/categories/:id — blocked while any product still uses it. */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  const inUse = s.products.filter((p) => p.category === id).length;
  if (inUse > 0) {
    return NextResponse.json(
      { error: `มีสินค้า ${inUse} รายการใช้หมวดนี้อยู่ — ย้ายหมวดสินค้าก่อนลบ` },
      { status: 409 },
    );
  }
  s.categories = s.categories.filter((c) => c.id !== id);
  return NextResponse.json({ ok: true });
}
