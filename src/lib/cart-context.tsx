"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  PRODUCTS,
  SUBSCRIPTION_INTERVALS,
  type Product,
  type SubscriptionInterval,
  type Variant,
} from "@/app/products-data";

type CartLine = {
  productId: string;
  variantId: string;
  subscription: SubscriptionInterval;
  quantity: number;
};

type CartItem = {
  line: CartLine;
  product: Product;
  variant: Variant;
  unitPrice: number; // after subscription discount
  subtotal: number;
  intervalLabel: string;
  discountPct: number;
};

type CartCtx = {
  lines: CartLine[];
  count: number;
  total: number;
  items: CartItem[];
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  add: (
    productId: string,
    variantId: string,
    subscription: SubscriptionInterval,
    qty?: number,
  ) => void;
  removeLine: (lineKey: string) => void;
  setLineQty: (lineKey: string, qty: number) => void;
  clear: () => void;
  lineKey: (l: CartLine) => string;
};

const Ctx = createContext<CartCtx | null>(null);
// v2: cart lines เปลี่ยนจาก bagSize เป็น variantId (สินค้าเป็น generic variants แล้ว)
const STORAGE_KEY = "petto:cart:v2";

const keyOf = (l: CartLine) =>
  `${l.productId}__${l.variantId}__${l.subscription}`;

export function CartProvider({
  products = PRODUCTS,
  subscriptionIntervals = SUBSCRIPTION_INTERVALS,
  children,
}: {
  /** แคตตาล็อกจาก server (store) — fallback เป็น seed ตอนไม่มีคนส่งมา */
  products?: Product[];
  subscriptionIntervals?: typeof SUBSCRIPTION_INTERVALS;
  children: ReactNode;
}) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time SSR-safe localStorage hydration; a lazy initializer would mismatch the server render
        if (Array.isArray(parsed)) setLines(parsed);
      }
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, hydrated]);

  const value = useMemo<CartCtx>(() => {
    const items: CartItem[] = lines
      .map((line) => {
        const product = products.find((x) => x.id === line.productId);
        if (!product) return null;
        const variant = product.variants.find((v) => v.id === line.variantId);
        if (!variant) return null;
        const interval = subscriptionIntervals.find(
          (i) => i.id === line.subscription,
        );
        const discountPct = interval?.discount ?? 0;
        const unitPrice = Math.round(variant.price * (1 - discountPct));
        return {
          line,
          product,
          variant,
          unitPrice,
          subtotal: unitPrice * line.quantity,
          intervalLabel: interval?.label ?? "One-time",
          discountPct,
        } satisfies CartItem;
      })
      .filter((x): x is CartItem => Boolean(x));
    const count = items.reduce((a, b) => a + b.line.quantity, 0);
    const total = items.reduce((a, b) => a + b.subtotal, 0);

    return {
      lines,
      count,
      total,
      items,
      isOpen,
      open: () => setOpen(true),
      close: () => setOpen(false),
      toggle: () => setOpen((v) => !v),
      lineKey: keyOf,
      add: (productId, variantId, subscription, qty = 1) => {
        const k = keyOf({ productId, variantId, subscription, quantity: 0 });
        setLines((prev) => {
          const idx = prev.findIndex((l) => keyOf(l) === k);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
            return next;
          }
          return [...prev, { productId, variantId, subscription, quantity: qty }];
        });
        setOpen(true);
      },
      removeLine: (lineKey) =>
        setLines((prev) => prev.filter((l) => keyOf(l) !== lineKey)),
      setLineQty: (lineKey, qty) =>
        setLines((prev) =>
          qty <= 0
            ? prev.filter((l) => keyOf(l) !== lineKey)
            : prev.map((l) =>
                keyOf(l) === lineKey ? { ...l, quantity: qty } : l,
              ),
        ),
      clear: () => setLines([]),
    };
  }, [lines, isOpen, products, subscriptionIntervals]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used within CartProvider");
  return v;
}
