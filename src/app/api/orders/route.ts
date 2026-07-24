import { NextResponse } from "next/server";

import { addMovements, store, stockRows } from "@/lib/admin-store";
import { promoDiscountAmount } from "@/lib/promo";
import {
  SUBSCRIPTION_INTERVALS,
  type SubscriptionInterval,
} from "@/app/products-data";
import type { Order, OrderLine } from "@/app/admin/_data";

/** Demo session — must match /api/profile. TODO(auth): real session. */
const SESSION_CUSTOMER_ID = "c-201";

/** เกณฑ์ค่าส่ง — ต้องตรงกับ CartDrawer (SHIPPING_FREE_OVER) */
const SHIPPING_FEE = 80;
const SHIPPING_FREE_OVER = 800;

type CheckoutLine = {
  productId: string;
  variantId: string;
  quantity: number;
  subscription: SubscriptionInterval;
};

/**
 * POST /api/orders — checkout จริงจากตะกร้า (mock session):
 * server คิดราคาเองทั้งหมดจาก store (ไม่เชื่อราคาที่ client ส่งมา),
 * ตรวจสต๊อกคงเหลือจาก ledger, ใช้โค้ดส่วนลด (ถ้ามี), ตัดสต๊อกเป็น
 * movement "out" ต่อรายการ, แล้วสร้างออเดอร์สถานะ "รอชำระ" พร้อม log
 */
export async function POST(req: Request) {
  const body = await req.json();
  const s = store();
  const user = s.customers.find((c) => c.id === SESSION_CUSTOMER_ID);
  if (!user) {
    return NextResponse.json({ error: "not signed in" }, { status: 401 });
  }

  const delivery = body.delivery ?? {};
  const name = String(delivery.name ?? "").trim();
  const phone = String(delivery.phone ?? "").trim();
  const address = String(delivery.address ?? "").trim();
  if (!name || !phone || !address) {
    return NextResponse.json(
      { error: "กรุณากรอกชื่อ เบอร์โทร และที่อยู่จัดส่ง" },
      { status: 400 },
    );
  }

  const rawLines: CheckoutLine[] = Array.isArray(body.lines) ? body.lines : [];
  if (rawLines.length === 0) {
    return NextResponse.json({ error: "ตะกร้าว่าง" }, { status: 400 });
  }

  // ── คิดราคาฝั่ง server + ตรวจสต๊อกจาก ledger ──
  const balances = new Map(stockRows().map((r) => [r.key, r.stock]));
  const lines: OrderLine[] = [];
  const deductions: { key: string; qty: number }[] = [];
  let subtotal = 0;
  let subscriptionDiscount = 0;
  let hasSubscription = false;
  let items = 0;

  for (const raw of rawLines) {
    const qty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
    const product = s.products.find((p) => p.id === raw.productId);
    const variant = product?.variants.find((v) => v.id === raw.variantId);
    if (!product || !variant) {
      return NextResponse.json(
        { error: "มีสินค้าในตะกร้าที่ไม่มีอยู่แล้ว — รีเฟรชหน้าแล้วลองใหม่" },
        { status: 409 },
      );
    }
    const key = `${product.id}__${variant.id}`;
    if ((balances.get(key) ?? 0) < qty) {
      return NextResponse.json(
        { error: `"${product.name} ${variant.name}" มีสต๊อกไม่พอ (เหลือ ${balances.get(key) ?? 0})` },
        { status: 409 },
      );
    }
    const interval = SUBSCRIPTION_INTERVALS.find(
      (i) => i.id === raw.subscription,
    );
    const discountPct = interval?.discount ?? 0;
    if (discountPct > 0) hasSubscription = true;
    const unitPrice = Math.round(variant.price * (1 - discountPct));

    subtotal += variant.price * qty;
    subscriptionDiscount += (variant.price - unitPrice) * qty;
    items += qty;
    lines.push({
      name: `${product.name} ${variant.name}`,
      qty,
      image: product.image,
    });
    deductions.push({ key, qty });
  }

  // ── โค้ดส่วนลด ──
  const code = String(body.promoCode ?? "").trim().toUpperCase();
  let promoDiscount = 0;
  let promoCode: string | null = null;
  if (code) {
    const promo = s.promos.find((p) => p.code === code && p.active);
    if (!promo) {
      return NextResponse.json(
        { error: `โค้ด "${code}" ใช้ไม่ได้หรือหมดอายุแล้ว` },
        { status: 422 },
      );
    }
    promoDiscount = promoDiscountAmount(promo, subtotal - subscriptionDiscount);
    promoCode = promo.code;
    promo.used += 1;
  }

  const discount = subscriptionDiscount + promoDiscount;
  const afterDiscount = subtotal - discount;
  const shipping = afterDiscount >= SHIPPING_FREE_OVER ? 0 : SHIPPING_FEE;
  const total = afterDiscount + shipping;

  // ── สร้างออเดอร์ + ตัดสต๊อกผ่าน ledger ──
  const maxNo = s.orders.reduce((m, o) => {
    const n = Number(o.id.replace(/^PT-/, ""));
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 10000);
  const id = `PT-${maxNo + 1}`;
  const now = new Date();

  for (const d of deductions) {
    addMovements([d.key], "out", d.qty, `ออเดอร์ ${id}`, "ระบบ");
  }

  const order: Order = {
    id,
    customer: user.name,
    date: now.toISOString().slice(0, 10),
    items,
    subtotal,
    discount,
    promoCode,
    shipping,
    total,
    status: "pending",
    subscription: hasSubscription,
    lines,
    payment: { method: null, slipUrl: null },
    statusLog: [
      {
        status: "pending",
        at: now.toISOString(),
        by: user.name,
        note: `สั่งซื้อผ่านหน้าเว็บ${promoCode ? ` · ใช้โค้ด ${promoCode}` : ""}`,
      },
    ],
    delivery: {
      name,
      phone,
      address,
      note: String(delivery.note ?? "").trim() || undefined,
    },
  };
  s.orders.unshift(order);
  return NextResponse.json(order, { status: 201 });
}
