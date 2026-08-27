"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useStorefrontSearch } from "@/lib/storefront-search-context";
import { cn } from "@/lib/utils";

export function Navbar({ storeName: _storeName = "Mae Boonsong" }: { storeName?: string }) {
  const [scrolled, setScrolled] = useState(false);
  const { count, toggle } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-out ${
        scrolled ? "py-3" : "py-6"
      }`}
    >
      <div className="mx-auto max-w-[1400px] px-6 md:px-10">
        <nav
          className={cn(
            "grid w-full grid-cols-[1fr_minmax(12rem,2fr)_auto] items-center gap-x-3 transition-all duration-500 sm:gap-x-4",
            scrolled ? "glass-bone rounded-none px-4 py-3 md:px-6" : "px-0 py-0",
          )}
        >
          <div aria-hidden />

          <NavbarSearch />

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/profile"
              aria-label="บัญชีของฉัน"
              title="บัญชีของฉัน"
              className="btn-tactile flex items-center justify-center border border-carbon/15 p-2.5 text-carbon hover:border-rust hover:text-rust"
            >
              <UserIcon className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={toggle}
              aria-label="Open cart"
              className="btn-tactile relative flex items-center gap-2 border border-carbon/15 px-3 py-2.5 font-mono text-[11px] tracking-[0.25em] text-carbon uppercase hover:border-rust hover:text-rust sm:px-4"
            >
              <BagIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Bag</span>
              <span aria-live="polite" className="font-sans tabular-nums">
                ({count})
              </span>
              {count > 0 && (
                <span className="absolute -top-1 -right-1 size-2 rounded-full bg-rust" />
              )}
            </button>
          </div>
        </nav>
      </div>
    </header>
  );
}

function NavbarSearch() {
  const { draft, setDraft, submitSearch } = useStorefrontSearch();

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    submitSearch();
  };

  return (
    <form
      onSubmit={onSubmit}
      className="relative w-full min-w-0 justify-self-stretch"
      role="search"
    >
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-carbon/40"
        aria-hidden
      />
      <input
        type="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Search"
        aria-label="Search products"
        className="h-9 w-full border border-carbon/15 bg-transparent pl-9 pr-3 text-[13px] text-carbon placeholder:text-carbon/40 outline-none transition-colors focus:border-carbon/30 md:h-10"
      />
    </form>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="5" r="2.8" />
      <path d="M2.5 14 A 5.5 5.5 0 0 1 13.5 14" />
    </svg>
  );
}

function BagIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 5 H 13 L 12 14 H 4 L 3 5 Z" />
      <path d="M5 5 V 4 A 3 3 0 0 1 11 4 V 5" />
    </svg>
  );
}
