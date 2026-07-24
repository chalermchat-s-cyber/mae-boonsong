import { NextResponse } from "next/server";

import { presentPromotion } from "@/lib/commerce-settings";
import { prisma } from "@/lib/prisma";
import { promoDiscountAmount } from "@/lib/promo";

export async function POST(req: Request) {
  const body = await req.json();
  const code = String(body.code ?? "").trim().toUpperCase();
  const base = Math.max(0, Number(body.base) || 0);
  const promotion = code
    ? await prisma.promotion.findUnique({ where: { code } })
    : null;
  const now = new Date();
  if (
    !promotion?.active ||
    (promotion.startsAt && promotion.startsAt > now) ||
    (promotion.endsAt && promotion.endsAt < now) ||
    (promotion.usageLimit !== null &&
      promotion.usageCount >= promotion.usageLimit)
  ) {
    return NextResponse.json(
      { error: "โค้ดใช้ไม่ได้หรือหมดอายุแล้ว" },
      { status: 422 },
    );
  }
  const promo = presentPromotion(promotion);
  return NextResponse.json({
    code: promo.code,
    label: promo.type,
    discount: promoDiscountAmount(promo, base),
  });
}
