import { NextResponse } from "next/server";

import { stockRows } from "@/lib/admin-store";

/**
 * GET /api/admin/stock — SKU-level rows (product × bag size).
 * `stock` is DERIVED from the movement ledger (opening balance + Σ movements);
 * there is deliberately no endpoint that writes the number directly — post to
 * /api/admin/stock/movements instead.
 */
export async function GET() {
  return NextResponse.json(stockRows());
}
