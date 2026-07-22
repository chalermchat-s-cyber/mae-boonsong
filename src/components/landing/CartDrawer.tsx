"use client";

import { useEffect } from "react";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";

const THB = new Intl.NumberFormat("th-TH");
const SHIPPING_FREE_OVER = 800;

export function CartDrawer() {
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
  } = useCart();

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

  const shippingShort = Math.max(0, SHIPPING_FREE_OVER - total);
  const freeShip = total >= SHIPPING_FREE_OVER;

  const subscriberItems = items.filter((i) => i.line.subscription !== "one-time");
  const subscriptionNote =
    subscriberItems.length > 0
      ? `Recurring after first delivery — see manifest for cadence.`
      : "";

  const mailtoBody = encodeURIComponent(
    [
      "Hello PETTO,",
      "",
      "I would like to place the following order:",
      "",
      ...items.map(
        (i) =>
          `• ${i.product.nameEn} (${i.bag.size} · ${i.intervalLabel}) × ${i.line.quantity}  — ฿${THB.format(i.subtotal)}${i.discountPct > 0 ? ` (saved ${Math.round(i.discountPct * 100)}%)` : ""}`,
      ),
      "",
      `Subtotal: ฿${THB.format(total)}`,
      `Shipping: ${freeShip ? "FREE" : "฿80"}`,
      `Total:    ฿${THB.format(freeShip ? total : total + 80)}`,
      ...(subscriptionNote ? ["", subscriptionNote] : []),
      "",
      "Name:",
      "Phone:",
      "Address:",
      "Notes:",
      "",
      "Thank you,",
    ].join("\n"),
  );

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
              Bag · ตะกร้า
            </p>
            <h2 className="display text-2xl text-carbon">
              {count} item{count === 1 ? "" : "s"}
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            className="btn-tactile font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/55 hover:text-carbon py-2"
            aria-label="Close cart"
          >
            Close
          </button>
        </header>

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
                      <Image
                        src={i.product.image}
                        alt={i.product.nameEn}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="display text-base text-carbon leading-tight truncate">
                        {i.product.nameEn}
                      </p>
                      <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-carbon/55 mt-0.5">
                        {i.bag.size.toUpperCase()} · {i.intervalLabel}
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

        {items.length > 0 && (
          <footer className="border-t border-carbon/10 px-6 md:px-8 py-6">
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
                    width: `${Math.min(100, (total / SHIPPING_FREE_OVER) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <dl className="space-y-1.5 mb-6">
              <div className="flex justify-between text-sm text-carbon/70">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">฿{THB.format(total)}</dd>
              </div>
              <div className="flex justify-between text-sm text-carbon/70">
                <dt>Shipping</dt>
                <dd>{freeShip ? "Free" : "฿80"}</dd>
              </div>
              <div className="flex justify-between display text-2xl text-carbon pt-3 border-t border-carbon/10 mt-3">
                <dt>Total</dt>
                <dd className="tabular-nums">
                  ฿{THB.format(freeShip ? total : total + 80)}
                </dd>
              </div>
            </dl>

            {subscriberItems.length > 0 && (
              <p className="font-mono text-[10px] tracking-[0.25em] uppercase text-rust mb-4 leading-relaxed">
                {subscriberItems.length} item
                {subscriberItems.length === 1 ? "" : "s"} on auto-delivery
              </p>
            )}

            <a
              href={`mailto:hello@petto.uplifttech.dev?subject=Order%20enquiry%20%E2%80%94%20${count}%20item${count === 1 ? "" : "s"}&body=${mailtoBody}`}
              className="btn-tactile block w-full text-center px-6 py-4 bg-carbon text-bone font-mono text-[11px] tracking-[0.3em] uppercase hover:bg-rust transition-colors"
            >
              Check out · ส่งคำสั่งซื้อ
            </a>
            <button
              type="button"
              onClick={clear}
              className="mt-3 w-full text-center font-mono text-[10px] tracking-[0.25em] uppercase text-carbon/45 hover:text-carbon transition-colors"
            >
              Clear bag
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
