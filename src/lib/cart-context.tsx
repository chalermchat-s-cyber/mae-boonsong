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
  type BagSize,
  type Product,
  type SubscriptionInterval,
} from "@/app/products-data";

type CartLine = {
  productId: string;
  bagSize: BagSize;
  subscription: SubscriptionInterval;
  quantity: number;
};

type CartItem = {
  line: CartLine;
  product: Product;
  bag: { size: BagSize; kg: number; price: number; stock: number };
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
    bagSize: BagSize,
    subscription: SubscriptionInterval,
    qty?: number,
  ) => void;
  removeLine: (lineKey: string) => void;
  setLineQty: (lineKey: string, qty: number) => void;
  clear: () => void;
  lineKey: (l: CartLine) => string;
};

const Ctx = createContext<CartCtx | null>(null);
const STORAGE_KEY = "petto:cart:v1";

const keyOf = (l: CartLine) =>
  `${l.productId}__${l.bagSize}__${l.subscription}`;

export function CartProvider({ children }: { children: ReactNode }) {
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
        const product = PRODUCTS.find((x) => x.id === line.productId);
        if (!product) return null;
        const bag = product.bagSizes.find((b) => b.size === line.bagSize);
        if (!bag) return null;
        const interval = SUBSCRIPTION_INTERVALS.find(
          (i) => i.id === line.subscription,
        );
        const discountPct = interval?.discount ?? 0;
        const unitPrice = Math.round(bag.price * (1 - discountPct));
        return {
          line,
          product,
          bag,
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
      add: (productId, bagSize, subscription, qty = 1) => {
        const k = keyOf({ productId, bagSize, subscription, quantity: 0 });
        setLines((prev) => {
          const idx = prev.findIndex(
            (l) => keyOf(l) === k,
          );
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
            return next;
          }
          return [...prev, { productId, bagSize, subscription, quantity: qty }];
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
  }, [lines, isOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used within CartProvider");
  return v;
}
