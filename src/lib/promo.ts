import type { Promo } from "@/app/admin/_data";

/**
 * ตีความส่วนลดจากข้อความ Promo.type ("ลด 12%" / "ลด ฿150") เป็นจำนวนบาท
 * เทียบกับยอด base — คืน 0 เมื่อ parse ไม่ได้
 */
export function promoDiscountAmount(promo: Promo, base: number): number {
  const pct = promo.type.match(/(\d+(?:\.\d+)?)\s*%/);
  if (pct) return Math.round(base * (Number(pct[1]) / 100));
  const amt = promo.type.replace(/,/g, "").match(/฿\s*(\d+)/);
  if (amt) return Math.min(base, Number(amt[1]));
  return 0;
}
