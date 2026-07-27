"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";

const NAV = [
  { href: "#shop", label: "Shop", th: "สินค้า" },
  { href: "#feed-calc", label: "Feed calc", th: "คำนวณ" },
  { href: "#atelier", label: "Atelier", th: "เรื่องเรา" },
  { href: "#journal", label: "Journal", th: "วารสาร" },
];

export function Navbar({
  storeName = "PETTO",
  showFeedCalc = true,
  showAtelier = true,
}: {
  storeName?: string;
  /** ซ่อนลิงก์ของ section ที่ถูกปิดจากหน้า ตั้งค่า → หน้าร้าน */
  showFeedCalc?: boolean;
  showAtelier?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const { count, toggle } = useCart();
  const nav = NAV.filter(
    (n) =>
      (n.href !== "#feed-calc" || showFeedCalc) &&
      (n.href !== "#atelier" || showAtelier),
  );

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
          className={`flex items-center justify-between transition-all duration-500 ${
            scrolled ? "glass-bone rounded-none px-6 py-3" : "px-0 py-0"
          }`}
        >
          <Link
            href="#top"
            className="group flex items-center gap-3"
            aria-label={`${storeName} — home`}
          >
            <PettoMark className="h-7 w-7 text-carbon" />
            <span className="display text-xl text-carbon">{storeName}</span>
          </Link>

          <ul className="hidden md:flex items-center gap-10">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="group flex items-baseline gap-2 text-carbon/80 hover:text-carbon transition-colors"
                >
                  <span className="text-[13px] tracking-wide font-medium">
                    {n.label}
                  </span>
                  <span className="font-thai text-[11px] text-carbon/45 group-hover:text-rust transition-colors">
                    {n.th}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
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
              className="btn-tactile relative flex items-center gap-2 font-mono text-[11px] tracking-[0.25em] uppercase px-4 py-2.5 border border-carbon/15 text-carbon hover:border-rust hover:text-rust"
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

function PettoMark({ className }: { className?: string }) {
  // Stylised petto profile — silhouette of dog face in profile
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* simplified petto silhouette */}
      <path d="M5 15 L 7 11 L 11 12 L 13 8 L 16 11 L 19 9 L 22 12 L 25 11 L 27 14 L 27 21 L 22 23 L 19 21 L 16 23 L 13 21 L 8 22 L 5 19 Z" />
      <circle cx="22" cy="14" r="0.6" fill="currentColor" />
    </svg>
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
