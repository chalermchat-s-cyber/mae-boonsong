"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart-context";
import type { StoreConfiguration } from "@/lib/store-configuration";

const THB = new Intl.NumberFormat("th-TH");

type Step = "cart" | "checkout";

/**
 * Provides the cart and delivery checkout flow for the storefront.
 * Client totals are previews only; the checkout API recalculates and validates
 * prices, promotions, and inventory before creating an order.
 */
export function CartDrawer({
  shipping,
}: {
  shipping: StoreConfiguration["shipping"];
}) {
  const router = useRouter();
  const {
    isOpen,
    close,
    items,
    count,
    total,
    setLineQty,
    removeLine,
    clear,
    lineKey,
    lines,
  } = useCart();

  const [step, setStep] = useState<Step>("cart");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{ code: string; discount: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, close]);

  const promoDiscount = promo?.discount ?? 0;
  const afterDiscount = Math.max(0, total - promoDiscount);
  const freeShip = afterDiscount >= shipping.freeOver;
  const shippingFee = freeShip ? 0 : shipping.fee;
  const grandTotal = afterDiscount + shippingFee;
  const shippingShort = Math.max(0, shipping.freeOver - afterDiscount);

  const subscriberItems = items.filter((i) => i.line.subscription !== "one-time");

  /** Validates a promotion code and updates the checkout price preview. */
  const applyPromo = async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoError(null);
    const res = await fetch("/api/promo-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, base: total }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setPromo(null);
      setPromoError(body?.error ?? "โค้ดใช้ไม่ได้");
      return;
    }
    const data = await res.json();
    setPromo({ code: data.code, discount: data.discount });
  };

  /** Sends cart and delivery data to the transactional checkout endpoint. */
  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lines: lines.map((l) => ({
          productId: l.productId,
          variantId: l.variantId,
          quantity: l.quantity,
          subscription: l.subscription,
        })),
        promoCode: promo?.code ?? "",
        delivery: { name, phone, address, note },
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      setError(body?.error ?? "สั่งซื้อไม่สำเร็จ ลองใหม่อีกครั้ง");
      return;
    }
    // รายการสั่งซื้อเข้าระบบแล้ว (สถานะรอชำระ) — พาไปหน้าบัญชีเพื่อชำระเงิน/แนบสลิปต่อ
    clear();
    setStep("cart");
    setPromo(null);
    setPromoInput("");
    close();
    router.push("/profile");
  };

  const inputCls =
    "w-full border border-carbon/15 bg-paper px-3 py-2.5 text-sm text-carbon outline-none placeholder:text-carbon/35 focus:border-rust/60";

  return (
    <>
      <div
        onClick={close}
        className={`fixed inset-0 z-[70] bg-carbon/40 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
      />

      <aside
        className={`fixed top-0 right-0 bottom-0 z-[71] w-full max-w-md bg-bone border-l border-carbon/10 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-label="Shopping bag"
        aria-hidden={!isOpen}
      >
        <header className="flex items-baseline justify-between px-6 md:px-8 py-6 border-b border-carbon/10">
          <div>
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-rust mb-1">
              {step === "cart" ? "Bag · ตะกร้า" : "Checkout · จัดส่ง"}
            </p>
            <h2 className="display text-2xl text-carbon">
              {step === "cart"
                ? `${count} item${count === 1 ? "" : "s"}`
                : "ข้อมูลจัดส่ง"}
            </h2>
          </div>
          <button
            type="button"
            onClick={step === "cart" ? close : () => setStep("cart")}
            className="btn-tactile font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/55 hover:text-carbon py-2"
            aria-label={step === "cart" ? "Close cart" : "Back to bag"}
          >
            {step === "cart" ? "Close" : "← Bag"}
          </button>
        </header>

        {/* ── STEP: cart ── */}
        {step === "cart" && (
          <div className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
            {items.length === 0 ? (
              <div className="py-24 text-center">
                <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/40 mb-3">
                  Your bag is empty
                </p>
                <p className="font-thai text-sm text-carbon/65 leading-relaxed">
                  ยังไม่มีของในตะกร้า ลองเพิ่มจากด้านล่าง
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-carbon/8">
                {items.map((i) => {
                  const k = lineKey(i.line);
                  return (
                    <li key={k} className="flex gap-4 py-5 first:pt-0 last:pb-0">
                      <div className="relative w-20 h-20 shrink-0 bg-paper border border-carbon/8">
                        {i.product.image ? (
                          <Image
                            src={i.product.image}
                            alt={i.product.nameEn}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="grid size-full place-items-center font-mono text-[9px] tracking-[0.2em] uppercase text-carbon/30">
                            No img
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="display text-base text-carbon leading-tight truncate">
                          {i.product.nameEn}
                        </p>
                        <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-carbon/55 mt-0.5">
                          {i.variant.name.toUpperCase()} · {i.intervalLabel}
                          {i.discountPct > 0 ? (
                            <span className="text-rust ml-2">
                              −{Math.round(i.discountPct * 100)}%
                            </span>
                          ) : null}
                        </p>

                        <div className="mt-2 flex items-baseline justify-between">
                          <div className="flex items-center gap-2 border border-carbon/15">
                            <button
                              type="button"
                              onClick={() => setLineQty(k, i.line.quantity - 1)}
                              aria-label="Decrease"
                              className="btn-tactile w-7 h-7 leading-none text-carbon/70 hover:text-carbon"
                            >
                              −
                            </button>
                            <span className="font-mono text-sm tabular-nums w-5 text-center text-carbon">
                              {i.line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => setLineQty(k, i.line.quantity + 1)}
                              aria-label="Increase"
                              className="btn-tactile w-7 h-7 leading-none text-carbon/70 hover:text-carbon"
                            >
                              +
                            </button>
                          </div>
                          <span className="display text-lg text-carbon tabular-nums">
                            ฿{THB.format(i.subtotal)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeLine(k)}
                          className="mt-2 font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/45 hover:text-rust transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* ── STEP: checkout ── */}
        {step === "checkout" && (
          <form
            id="checkout-form"
            onSubmit={submitOrder}
            className="flex-1 overflow-y-auto px-6 md:px-8 py-6 space-y-4"
          >
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/55">
                ชื่อผู้รับ
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ชื่อ-นามสกุล"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/55">
                เบอร์โทร
              </span>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/55">
                ที่อยู่จัดส่ง
              </span>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="บ้านเลขที่ ถนน แขวง/เขต จังหวัด รหัสไปรษณีย์"
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/55">
                โน้ตถึงร้าน (ไม่บังคับ)
              </span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น ฝากไว้หน้าบ้าน / หมาแพ้ไก่"
                className={inputCls}
              />
            </label>

            {/* โค้ดส่วนลด */}
            <div>
              <span className="mb-1.5 block font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/55">
                โค้ดส่วนลด
              </span>
              <div className="flex gap-2">
                <input
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    setPromoError(null);
                  }}
                  placeholder="เช่น WELCOME12"
                  className={`${inputCls} font-mono uppercase`}
                />
                <button
                  type="button"
                  onClick={applyPromo}
                  className="btn-tactile shrink-0 border border-carbon/15 px-4 font-mono text-[10px] tracking-[0.25em] uppercase text-carbon hover:border-rust hover:text-rust"
                >
                  ใช้โค้ด
                </button>
              </div>
              {promo && (
                <p className="mt-1.5 font-thai text-xs text-rust">
                  ใช้โค้ด {promo.code} — ลด ฿{THB.format(promo.discount)}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setPromo(null);
                      setPromoInput("");
                    }}
                    className="underline underline-offset-2 text-carbon/45 hover:text-carbon"
                  >
                    เอาออก
                  </button>
                </p>
              )}
              {promoError && (
                <p className="mt-1.5 font-thai text-xs text-carbon/60">
                  {promoError}
                </p>
              )}
            </div>

            {error && (
              <p className="border border-rust/40 bg-rust/5 px-3 py-2.5 font-thai text-xs text-rust">
                {error}
              </p>
            )}
          </form>
        )}

        {items.length > 0 && (
          <footer className="border-t border-carbon/10 px-6 md:px-8 py-6">
            {step === "cart" && (
              <div className="mb-5">
                <div className="flex items-baseline justify-between text-[11px] mb-1.5">
                  <span className="font-mono tracking-[0.2em] uppercase text-carbon/55">
                    {freeShip ? "Free shipping unlocked" : "To free shipping"}
                  </span>
                  <span className="font-mono tabular-nums text-carbon/70">
                    {freeShip ? "✓" : `฿${THB.format(shippingShort)} away`}
                  </span>
                </div>
                <div className="h-px bg-carbon/10 relative overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-rust transition-[width] duration-500"
                    style={{
                      width: `${
                        shipping.freeOver <= 0
                          ? 100
                          : Math.min(
                              100,
                              (afterDiscount / shipping.freeOver) * 100,
                            )
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            <dl className="space-y-1.5 mb-6">
              <div className="flex justify-between text-sm text-carbon/70">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">฿{THB.format(total)}</dd>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-sm text-rust">
                  <dt>
                    ส่วนลด{" "}
                    <span className="font-mono text-[11px]">{promo?.code}</span>
                  </dt>
                  <dd className="tabular-nums">−฿{THB.format(promoDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-sm text-carbon/70">
                <dt>Shipping</dt>
                <dd>{freeShip ? "Free" : `฿${shipping.fee}`}</dd>
              </div>
              <div className="flex justify-between display text-2xl text-carbon pt-3 border-t border-carbon/10 mt-3">
                <dt>Total</dt>
                <dd className="tabular-nums">฿{THB.format(grandTotal)}</dd>
              </div>
            </dl>

            {step === "cart" && subscriberItems.length > 0 && (
              <p className="font-mono text-[10px] tracking-[0.25em] uppercase text-rust mb-4 leading-relaxed">
                {subscriberItems.length} item
                {subscriberItems.length === 1 ? "" : "s"} on auto-delivery
              </p>
            )}

            {step === "cart" ? (
              <button
                type="button"
                onClick={() => setStep("checkout")}
                className="btn-tactile block w-full text-center px-6 py-4 bg-carbon text-bone font-mono text-[11px] tracking-[0.3em] uppercase hover:bg-rust transition-colors"
              >
                Check out · กรอกที่อยู่จัดส่ง
              </button>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="btn-tactile block w-full text-center px-6 py-4 bg-carbon text-bone font-mono text-[11px] tracking-[0.3em] uppercase hover:bg-rust transition-colors disabled:opacity-60"
              >
                {submitting ? "กำลังสั่งซื้อ…" : `ยืนยันสั่งซื้อ · ฿${THB.format(grandTotal)}`}
              </button>
            )}
            {step === "cart" && (
              <button
                type="button"
                onClick={clear}
                className="mt-3 w-full text-center font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/45 hover:text-carbon transition-colors"
              >
                Clear bag
              </button>
            )}
            {step === "checkout" && (
              <p className="mt-3 text-center font-thai text-xs text-carbon/55">
                ยืนยันแล้วรายการสั่งซื้อจะรอชำระเงิน — ไปเลือกวิธีจ่าย/แนบสลิปได้ที่หน้าบัญชี
              </p>
            )}
          </footer>
        )}
      </aside>
    </>
  );
}
