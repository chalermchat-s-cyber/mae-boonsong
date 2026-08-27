"use client";

import { useState } from "react";
import Image from "next/image";
import { useCart } from "@/lib/cart-context";
import { type Product } from "@/app/products-data";

const THB = new Intl.NumberFormat("th-TH");

/**
 * Renders one live catalogue product with variant controls.
 * Out-of-stock variants remain visible for context but cannot be added to cart.
 */
export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const sizeChoice = product.storefrontOptions?.sizeChoice ?? true;
  // default = ตัวเลือกกลาง (ถ้ามี ≥2) เหมือนเดิม
  const defaultVariant =
    product.variants[Math.min(1, product.variants.length - 1)];
  const [variantId, setVariantId] = useState<string>(defaultVariant.id);

  const selectedVariant =
    product.variants.find((v) => v.id === variantId) ?? defaultVariant;
  const soldOut = selectedVariant.stock <= 0;
  const displayPrice = selectedVariant.price;

  return (
    <article className="group relative">
      {/* Image — bone bg with thin border */}
      <figure className="relative w-full aspect-square overflow-hidden bg-paper border border-carbon/8">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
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
        <h3 className="display text-xl text-carbon font-thai">{product.name}</h3>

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

        {/* Price + add */}
        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="display text-2xl text-carbon tabular-nums">
              ฿{THB.format(displayPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => add(product.id, selectedVariant.id, "one-time")}
            disabled={soldOut}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-3 bg-carbon text-bone font-mono text-[10px] tracking-[0.25em] uppercase hover:bg-rust transition-colors shrink-0"
            aria-label={`Add ${product.name} to bag`}
          >
            {soldOut ? "Sold out" : "+ Add"}
          </button>
        </div>
      </div>
    </article>
  );
}
