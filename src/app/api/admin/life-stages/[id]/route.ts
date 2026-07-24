import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";

type Params = { params: Promise<{ id: string }> };

/** PATCH /api/admin/life-stages/:id — rename. The id never changes. */
export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const body = await req.json();
  const stage = store().lifeStages.find((l) => l.id === id);
  if (!stage) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (typeof body.th === "string" && body.th.trim()) stage.th = body.th.trim();
  return NextResponse.json(stage);
}

/** DELETE /api/admin/life-stages/:id — blocked while any product still uses it. */
export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params;
  const s = store();
  const inUse = s.products.filter((p) => p.lifeStage === id).length;
  if (inUse > 0) {
    return NextResponse.json(
      { error: `มีสินค้า ${inUse} รายการใช้ช่วงวัยนี้อยู่ — ย้ายก่อนลบ` },
      { status: 409 },
    );
  }
  s.lifeStages = s.lifeStages.filter((l) => l.id !== id);
  return NextResponse.json({ ok: true });
}
