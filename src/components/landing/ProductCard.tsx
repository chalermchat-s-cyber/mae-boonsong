"use client";

import { useState } from "react";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import {
  SUBSCRIPTION_INTERVALS,
  type Product,
  type SubscriptionInterval,
} from "@/app/products-data";

const THB = new Intl.NumberFormat("th-TH");

/**
 * Renders one live catalogue product with variant and subscription controls.
 * Out-of-stock variants remain visible for context but cannot be added to cart.
 */
export function ProductCard({
  product,
  subscriptionIntervals = SUBSCRIPTION_INTERVALS,
}: {
  product: Product;
  subscriptionIntervals?: typeof SUBSCRIPTION_INTERVALS;
}) {
  const { add } = useCart();
  // per-product toggles จากหลังบ้าน — ปิดแล้วซ่อน choice ทิ้งทั้งบล็อก
  const sizeChoice = product.storefrontOptions?.sizeChoice ?? true;
  const subscriptionChoice = product.storefrontOptions?.subscriptionChoice ?? true;
  // default = ตัวเลือกกลาง (ถ้ามี ≥2) เหมือนเดิม
  const defaultVariant =
    product.variants[Math.min(1, product.variants.length - 1)];
  const [variantId, setVariantId] = useState<string>(defaultVariant.id);
  const [subscription, setSubscription] = useState<SubscriptionInterval>(
    subscriptionChoice ? "4w" : "one-time",
  );
  const [ingredientsOpen, setIngredientsOpen] = useState(false);

  const selectedVariant =
    product.variants.find((v) => v.id === variantId) ?? defaultVariant;
  const soldOut = selectedVariant.stock <= 0;
  const interval = subscriptionIntervals.find((i) => i.id === subscription)!;
  const displayPrice = Math.round(selectedVariant.price * (1 - interval.discount));

  return (
    <article className="group relative">
      {/* Image — bone bg with thin border */}
      <figure className="relative w-full aspect-square overflow-hidden bg-paper border border-carbon/8">
        {product.image ? (
          <Image
            src={product.image}
            alt={`${product.nameEn} — PETTO`}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        ) : (
          <span className="grid size-full place-items-center font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/30">
            No image
          </span>
        )}

        {/* Badge */}
        {product.badge && (
          <span
            className={`absolute top-3 left-3 font-mono text-[10px] tracking-[0.25em] uppercase px-2 py-1 ${
              product.badge === "bestseller"
                ? "bg-rust text-bone"
                : product.badge === "new"
                  ? "bg-carbon text-bone"
                  : "bg-bone text-carbon border border-carbon/10"
            }`}
          >
            {product.badge.replace("-", " ")}
          </span>
        )}

        {/* Life stage chip */}
        <span className="absolute top-3 right-3 font-mono text-[10px] tracking-[0.25em] uppercase bg-bone/95 text-carbon/75 px-2 py-1 border border-carbon/10">
          {product.lifeStage}
        </span>
      </figure>

      {/* Caption */}
      <div className="mt-5">
        <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-rust mb-1.5">
          {product.brand} · {product.protein}
        </p>
        <h3 className="display text-xl text-carbon">{product.nameEn}</h3>
        <p className="font-thai text-xs text-carbon/55 mt-1 leading-relaxed line-clamp-1">
          {product.name}
        </p>

        {/* Variant segmented control — ปิดได้รายสินค้าจากหลังบ้าน */}
        {sizeChoice && product.variants.length > 1 ? (
        <div className="mt-5">
          <div className="flex items-baseline justify-between mb-2">
            <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/50">
              Options
            </span>
            {selectedVariant.detail && (
              <span className="font-mono text-[10px] text-carbon/40 tabular-nums">
                {selectedVariant.detail}
              </span>
            )}
          </div>
          <div
            className="grid border border-carbon/15"
            style={{
              gridTemplateColumns: `repeat(${product.variants.length}, 1fr)`,
            }}
          >
            {product.variants.map((v, i) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                disabled={v.stock <= 0}
                aria-pressed={variantId === v.id}
                className={`btn-tactile px-1 py-2.5 text-[12px] font-medium tabular-nums transition-colors ${
                  variantId === v.id
                    ? "bg-carbon text-bone"
                    : v.stock <= 0
                      ? "cursor-not-allowed text-carbon/25 line-through"
                      : "text-carbon/65 hover:text-carbon"
                } ${i !== product.variants.length - 1 ? "border-r border-carbon/15" : ""}`}
              >
                {v.name}
                {v.detail && (
                  <span
                    className={`block truncate text-[9px] font-mono tracking-[0.1em] ${
                      variantId === v.id ? "text-bone/65" : "text-carbon/40"
                    }`}
                  >
                    {v.detail}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
        ) : (
          <div className="mt-5 flex items-baseline justify-between border border-carbon/15 px-3 py-2.5">
            <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/50">
              Options
            </span>
            <span className="text-[12px] font-medium tabular-nums text-carbon">
              {selectedVariant.name}
              {selectedVariant.detail ? ` · ${selectedVariant.detail}` : ""}
            </span>
          </div>
        )}

        {/* Subscription radio row — ปิดได้รายสินค้าจากหลังบ้าน */}
        {subscriptionChoice && (
        <div className="mt-4">
          <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/50 mb-2">
            Delivery
          </p>
          <ul className="grid grid-cols-2 gap-px bg-carbon/10">
            {subscriptionIntervals.map((iv) => (
              <li key={iv.id} className="bg-bone">
                <button
                  type="button"
                  onClick={() => setSubscription(iv.id)}
                  aria-pressed={subscription === iv.id}
                  className={`btn-tactile w-full text-left px-3 py-2 transition-colors ${
                    subscription === iv.id
                      ? "bg-carbon text-bone"
                      : "hover:bg-carbon/5"
                  }`}
                >
                  <span className="block text-[11px] font-medium">
                    {iv.label}
                  </span>
                  <span
                    className={`block font-mono text-[9px] tracking-[0.15em] uppercase ${
                      subscription === iv.id ? "text-bone/60" : "text-rust"
                    }`}
                  >
                    {iv.discount > 0 ? `Save ${(iv.discount * 100).toFixed(0)}%` : "No discount"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        )}

        {/* Price + add */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="display text-2xl text-carbon tabular-nums">
              ฿{THB.format(displayPrice)}
              {interval.discount > 0 && (
                <span className="font-mono text-[11px] text-carbon/35 line-through ml-2 font-normal">
                  ฿{THB.format(selectedVariant.price)}
                </span>
              )}
            </p>
            <p className="font-mono text-[10px] tracking-[0.2em] text-carbon/45 mt-0.5">
              ★ {product.rating.toFixed(1)} · {THB.format(product.ratingCount)} reviews
            </p>
          </div>
          <button
            type="button"
            onClick={() => add(product.id, selectedVariant.id, subscription)}
            disabled={soldOut}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-3 bg-carbon text-bone font-mono text-[10px] tracking-[0.25em] uppercase hover:bg-rust transition-colors shrink-0"
            aria-label={`Add ${product.nameEn} to bag`}
          >
            {soldOut ? "Sold out" : "+ Add"}
          </button>
        </div>

        {/* Ingredient transparency toggle */}
        <button
          type="button"
          onClick={() => setIngredientsOpen((v) => !v)}
          className="mt-4 w-full flex items-baseline justify-between py-2 border-t border-carbon/10 text-left text-carbon/55 hover:text-rust transition-colors"
          aria-expanded={ingredientsOpen}
        >
          <span className="font-mono text-[10px] tracking-[0.3em] uppercase">
            Ingredients · ส่วนผสม
          </span>
          <span className="font-mono text-[10px]">
            {ingredientsOpen ? "−" : "+"}
          </span>
        </button>
        {ingredientsOpen && (
          <div className="border-t border-carbon/10 pt-4">
            <ul className="space-y-1.5 mb-4">
              {product.ingredients.map((ing, i) => (
                <li
                  key={ing}
                  className="flex items-baseline gap-3 text-xs text-carbon/70"
                >
                  <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-carbon/35 tabular-nums w-5">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{ing}</span>
                </li>
              ))}
            </ul>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-carbon/10 pt-3">
              {product.guaranteedAnalysis.map((s) => (
                <div key={s.k} className="flex justify-between text-[11px]">
                  <dt className="text-carbon/45 font-mono uppercase tracking-[0.15em]">
                    {s.k}
                  </dt>
                  <dd className="text-carbon/85 tabular-nums">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </article>
  );
}
