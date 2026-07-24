import { NextResponse } from "next/server";

import {
  addMovements,
  movementsFor,
  stockRows,
  type MovementType,
} from "@/lib/admin-store";

/** GET /api/admin/stock/movements?key=<productId__size> — ledger for one SKU, newest first. */
export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "key is required" }, { status: 400 });
  }
  return NextResponse.json(movementsFor(key));
}

/**
 * POST /api/admin/stock/movements — append ledger entries (the only stock write).
 * Body: { keys: string[]; type: "in" | "out" | "count"; qty: number; note?: string }
 * - in    → รับเข้า +qty
 * - out   → ตัดออก −qty
 * - count → qty คือจำนวนที่นับได้จริง; ระบบบันทึก delta ระหว่างนับจริงกับยอดปัจจุบัน
 * Responds with the refreshed SKU rows so the UI needs no second fetch.
 */
export async function POST(req: Request) {
  const body = await req.json();
  const type = body.type as MovementType;
  if (!["in", "out", "count"].includes(type)) {
    return NextResponse.json({ error: "invalid type" }, { status: 400 });
  }
  const qty = Number(body.qty);
  if (!Number.isFinite(qty) || qty < 0) {
    return NextResponse.json({ error: "invalid qty" }, { status: 400 });
  }
  addMovements(
    body.keys ?? [],
    type,
    qty,
    String(body.note ?? "").trim() || "—",
    // TODO(auth): use the signed-in admin once real auth lands.
    "Anon Suphatphon",
  );
  return NextResponse.json(stockRows());
}
