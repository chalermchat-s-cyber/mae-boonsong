import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import type { LifeStageDef } from "@/app/products-data";

/** GET /api/admin/life-stages — product life stages (ช่วงวัย). */
export async function GET() {
  return NextResponse.json(store().lifeStages);
}

/** POST /api/admin/life-stages — create. Body: { th, id? }. */
export async function POST(req: Request) {
  const body = await req.json();
  const th = String(body.th ?? "").trim();
  if (!th) {
    return NextResponse.json({ error: "th is required" }, { status: 400 });
  }
  const s = store();
  let id =
    String(body.id ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `stage-${s.lifeStages.length + 1}`;
  while (s.lifeStages.some((l) => l.id === id)) id = `${id}-2`;
  const stage: LifeStageDef = { id, th };
  s.lifeStages.push(stage);
  return NextResponse.json(stage, { status: 201 });
}
