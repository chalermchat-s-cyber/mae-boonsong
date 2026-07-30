"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "./ProductCard";
import {
  SUBSCRIPTION_INTERVALS,
  type Category,
  type CategoryDef,
  type Product,
} from "@/app/products-data";

type CategoryFilter = "all" | Category;
type SortOrder = "popular" | "price-asc" | "price-desc";

const SORTS: { id: SortOrder; label: string }[] = [
  { id: "popular", label: "Popular" },
  { id: "price-asc", label: "Price ↑" },
  { id: "price-desc", label: "Price ↓" },
];

export function ProductGrid({
  products,
  categories,
  subscriptionIntervals = SUBSCRIPTION_INTERVALS,
}: {
  products: Product[];
  categories: CategoryDef[];
  subscriptionIntervals?: typeof SUBSCRIPTION_INTERVALS;
}) {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [sort, setSort] = useState<SortOrder>("popular");

  const items = useMemo(() => {
    let r = products.filter((p) =>
      category === "all" ? true : p.category === category,
    );
    const midPrice = (p: Product) =>
      p.variants[Math.min(1, p.variants.length - 1)]?.price ?? 0;
    r = [...r].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return midPrice(a) - midPrice(b);
        case "price-desc":
          return midPrice(b) - midPrice(a);
        case "popular":
        default:
          return b.ratingCount - a.ratingCount;
      }
    });
    return r;
  }, [products, category, sort]);

  return (
    <section
      id="shop"
      className="relative bg-background border-t border-carbon/10"
    >
      <div className="mx-auto max-w-[1400px] px-6 md:px-10 py-24 md:py-32">
        <header className="mb-12 md:mb-16 grid grid-cols-1 md:grid-cols-12 gap-6 items-end">
          <div className="md:col-span-7">
            <p className="label mb-5">The eight · 08 of 08</p>
            <h2 className="display text-[clamp(2.25rem,5vw,4rem)] text-carbon">
              Eight bags.
              <br />
              <span className="text-rust">No more, no less.</span>
            </h2>
          </div>
          <p className="md:col-span-4 md:col-start-9 font-thai text-sm md:text-base text-carbon/65 leading-relaxed">
            สี่เม็ดแห้ง หนึ่งเปียก สองขนม หนึ่งแท่งเคี้ยว — ทุกสูตรเราออกแบบให้
            หมาในกรุงเทพกินได้ครบสมดุล
          </p>
        </header>

        {/* Filters */}
        <div className="border-y border-carbon/10 py-5 mb-12 flex flex-wrap items-center justify-between gap-6">
          <ul className="flex flex-wrap items-center gap-2">
            <FilterPill
              active={category === "all"}
              onClick={() => setCategory("all")}
              label="All"
              th="ทั้งหมด"
            />
            {categories.map((c) => (
              <FilterPill
                key={c.id}
                active={category === c.id}
                onClick={() => setCategory(c.id)}
                label={c.label}
                th={c.th}
              />
            ))}
          </ul>
          <label className="flex items-center gap-3">
            <span className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/45">
              Sort
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOrder)}
              className="bg-transparent border-b border-carbon/20 hover:border-rust focus:border-rust outline-none px-1 py-1 text-sm text-carbon transition-colors"
              aria-label="Sort products"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/45 mb-8">
          Showing {items.length} of {products.length}
        </p>

        {items.length === 0 ? (
          <div className="border border-dashed border-carbon/15 py-24 text-center">
            <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-carbon/50">
              No bags in this row
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-16 md:gap-x-8 md:gap-y-20">
            {items.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                subscriptionIntervals={subscriptionIntervals}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function FilterPill({
  active,
  onClick,
  label,
  th,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  th: string;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`btn-tactile inline-flex items-baseline gap-2 px-4 py-2 border text-sm transition-colors ${
          active
            ? "border-carbon bg-carbon text-bone"
            : "border-carbon/15 text-carbon/70 hover:border-carbon/40 hover:text-carbon"
        }`}
        aria-pressed={active}
      >
        <span className="font-medium">{label}</span>
        <span
          className={`font-thai text-[11px] ${active ? "text-bone/60" : "text-carbon/45"}`}
        >
          {th}
        </span>
      </button>
    </li>
  );
}
