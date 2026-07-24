// In-memory data store backing the /api/admin/* route handlers.
// Seeded from the mock catalogue; every mutation from the admin UI goes through
// here so the API layer behaves like a real backend (swap this file for a DB
// client and the routes/pages stay unchanged). Kept on globalThis so the data
// survives dev-server HMR reloads — it still resets on a full restart, which is
// the intended behaviour for a demo.

import {
  CATEGORIES,
  LIFE_STAGES,
  PRODUCTS,
  type CategoryDef,
  type LifeStageDef,
  type Product,
} from "@/app/products-data";
import {
  CUSTOMERS,
  ORDERS,
  PAYMENT_SETTINGS,
  PROMOS,
  SEED_MEDIA,
  STOREFRONT_SETTINGS,
  USERS,
  type AdminUser,
  type Customer,
  type MediaItem,
  type Order,
  type PaymentSettings,
  type Promo,
  type StorefrontSettings,
} from "@/app/admin/_data";

/* ── stock movement ledger ──
 * Inventory is LOG-based: the balance of a SKU is its opening balance (the
 * seeded `bagSizes[].stock`) plus the sum of movements — never a number that
 * gets overwritten in place. That keeps every change auditable (who/when/why)
 * and maps 1:1 to how the real DB schema should look. */

export type MovementType = "in" | "out" | "count";

export type StockMovement = {
  id: string;
  /** `${productId}__${size}` — same key as {@link StockRow}. */
  key: string;
  type: MovementType;
  /** Signed quantity: `in` > 0, `out` < 0, `count` = delta from the physical count. */
  qty: number;
  note: string;
  by: string;
  at: string; // ISO datetime
};

/** A few seeded movements so the ledger reads as live history, not an empty table. */
const SEED_MOVEMENTS: StockMovement[] = [
  { id: "m-001", key: "k-001__3kg", type: "in", qty: 40, note: "รับล็อตผลิต #L-0712", by: "เบล คลังสินค้า", at: "2026-07-18T09:20:00+07:00" },
  { id: "m-002", key: "k-001__3kg", type: "out", qty: -6, note: "ออเดอร์ PT-10427/PT-10428", by: "ระบบ", at: "2026-07-22T08:05:00+07:00" },
  { id: "m-003", key: "k-001__8kg", type: "count", qty: -2, note: "นับสต๊อกประจำสัปดาห์ — ถุงชำรุด 2", by: "เบล คลังสินค้า", at: "2026-07-20T17:00:00+07:00" },
  { id: "m-004", key: "k-002__1kg", type: "in", qty: 24, note: "รับล็อตผลิต #L-0715", by: "เบล คลังสินค้า", at: "2026-07-21T10:40:00+07:00" },
];

export type AdminStore = {
  /** Bump {@link SEED_VERSION} when the seed SHAPE changes — see store(). */
  seedVersion: number;
  products: Product[];
  orders: Order[];
  customers: Customer[];
  users: AdminUser[];
  promos: Promo[];
  movements: StockMovement[];
  payment: PaymentSettings;
  media: MediaItem[];
  storefront: StorefrontSettings;
  categories: CategoryDef[];
  lifeStages: LifeStageDef[];
};

/**
 * Bump this whenever the seed data's SHAPE changes (new field, new collection).
 * The store lives on globalThis so it survives HMR — without the version stamp
 * a dev session keeps serving stale-shaped records after the code moves on.
 */
const SEED_VERSION = 9;

const g = globalThis as typeof globalThis & { __pettoAdminStore?: AdminStore };

export function store(): AdminStore {
  if (g.__pettoAdminStore?.seedVersion !== SEED_VERSION) {
    g.__pettoAdminStore = {
      seedVersion: SEED_VERSION,
      products: structuredClone(PRODUCTS),
      orders: structuredClone(ORDERS),
      customers: structuredClone(CUSTOMERS),
      users: structuredClone(USERS),
      promos: structuredClone(PROMOS),
      movements: structuredClone(SEED_MOVEMENTS),
      payment: structuredClone(PAYMENT_SETTINGS),
      media: structuredClone(SEED_MEDIA),
      storefront: structuredClone(STOREFRONT_SETTINGS),
      categories: structuredClone(CATEGORIES),
      lifeStages: structuredClone(LIFE_STAGES),
    };
  }
  return g.__pettoAdminStore;
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ── stock: SKU-level view over products' bagSizes ── */

export type StockRow = {
  /** `${productId}__${variantId}` — stable key shared with the UI. */
  key: string;
  productName: string;
  productNameEn: string;
  image: string;
  category: Product["category"];
  /** Variant display name เช่น "3kg" / "2-pack" / "ไซซ์ M" */
  variantName: string;
  variantDetail?: string;
  price: number;
  /** Derived: opening balance + Σ movements. Never stored directly. */
  stock: number;
  /** How many ledger entries this SKU has (opening balance excluded). */
  movementCount: number;
};

/** Σ movement qty per SKU key. */
function movementTotals(): Map<string, { sum: number; count: number }> {
  const totals = new Map<string, { sum: number; count: number }>();
  for (const m of store().movements) {
    const t = totals.get(m.key) ?? { sum: 0, count: 0 };
    t.sum += m.qty;
    t.count += 1;
    totals.set(m.key, t);
  }
  return totals;
}

export function stockRows(): StockRow[] {
  const totals = movementTotals();
  return store().products.flatMap((p) =>
    p.variants.map((v) => {
      const key = `${p.id}__${v.id}`;
      const t = totals.get(key);
      return {
        key,
        productName: p.name,
        productNameEn: p.nameEn,
        image: p.image,
        category: p.category,
        variantName: v.name,
        variantDetail: v.detail,
        price: v.price,
        stock: v.stock + (t?.sum ?? 0),
        movementCount: t?.count ?? 0,
      };
    }),
  );
}

/** Ledger entries for one SKU, newest first. */
export function movementsFor(key: string): StockMovement[] {
  return store()
    .movements.filter((m) => m.key === key)
    .sort((a, b) => b.at.localeCompare(a.at));
}

/**
 * Append a movement per SKU key — the ONLY way stock changes.
 * - `in`  → +qty (รับเข้า)
 * - `out` → −qty (ตัดออก/เสียหาย)
 * - `count` → the caller sends the physically-counted quantity; the recorded
 *   movement is the DELTA between that count and the current balance.
 */
export function addMovements(
  keys: string[],
  type: MovementType,
  qty: number,
  note: string,
  by: string,
): StockMovement[] {
  const balances = new Map(stockRows().map((r) => [r.key, r.stock]));
  const at = new Date().toISOString();
  const created: StockMovement[] = [];
  for (const key of keys) {
    if (!balances.has(key)) continue;
    const amount =
      type === "in"
        ? Math.abs(qty)
        : type === "out"
          ? -Math.abs(qty)
          : Math.max(0, qty) - (balances.get(key) ?? 0); // count → delta
    if (amount === 0) continue;
    const movement: StockMovement = {
      id: newId("m"),
      key,
      type,
      qty: amount,
      note,
      by,
      at,
    };
    store().movements.push(movement);
    created.push(movement);
  }
  return created;
}
