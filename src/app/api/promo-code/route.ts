import { NextResponse } from "next/server";

import { store } from "@/lib/admin-store";
import { promoDiscountAmount } from "@/lib/promo";

/**
 * POST /api/promo-code — PUBLIC: ตรวจโค้ดก่อน checkout เพื่อโชว์ยอดลดใน
 * ตะกร้า Body: { code, base } — ยอดจริงคิดซ้ำฝั่ง server ตอน POST /api/orders
 */
export async function POST(req: Request) {
  const body = await req.json();
  const code = String(body.code ?? "").trim().toUpperCase();
  const base = Math.max(0, Number(body.base) || 0);
  const promo = store().promos.find((p) => p.code === code && p.active);
  if (!promo) {
    return NextResponse.json(
      { error: "โค้ดใช้ไม่ได้หรือหมดอายุแล้ว" },
      { status: 422 },
    );
  }
  return NextResponse.json({
    code: promo.code,
    label: promo.type,
    discount: promoDiscountAmount(promo, base),
  });
}
