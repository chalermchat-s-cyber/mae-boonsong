"use client";

import * as React from "react";
import { motion } from "motion/react";
import { LayoutGrid, Table2 } from "lucide-react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import { cn } from "@/lib/utils";

export type ViewMode = "card" | "table";

/* ─────────────────────────── Hook ─────────────────────────── */

/**
 * Per-table view choices, persisted together under `petto-view-modes`. Values are
 * stored as plain strings so a table can register extra views beyond card/table
 * (e.g. a "docs" matrix) — see the generic {@link useViewMode}.
 */
interface ViewModeStore {
  modes: Record<string, string>;
  setMode: (key: string, mode: string) => void;
}

const emptySubscribe = () => () => {};

const useViewModeStore = create<ViewModeStore>()(
  persist(
    (set) => ({
      modes: {},
      setMode: (key, mode) => set((s) => ({ modes: { ...s.modes, [key]: mode } })),
    }),
    { name: "petto-view-modes", skipHydration: true },
  ),
);

/**
 * Persists a view choice per `key` in the Zustand view-mode store. Server and
 * first client render use `initial` (a mounted gate), so the stored value lands
 * after hydration and never causes a mismatch.
 *
 * Generic over the view union `V` (defaults to the card/table {@link ViewMode})
 * so a table with extra tabs — e.g. `"card" | "table" | "docs"` — gets a setter
 * typed to its own keys while the store keeps holding plain strings.
 */
export function useViewMode<V extends string = ViewMode>(
  key: string,
  // NoInfer: `V` comes from an explicit type argument only, never narrowed from
  // the `initial` literal — so `useViewMode("k", "table")` stays `ViewMode`.
  initial: NoInfer<V> = "card" as V,
): [V, (mode: V) => void] {
  const stored = useViewModeStore((s) => s.modes[key]) as V | undefined;
  const setModeRaw = useViewModeStore((s) => s.setMode);

  // Hydration gate without setState-in-an-effect: the server snapshot is false,
  // the client snapshot true — so it flips right after hydration, never during.
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  React.useEffect(() => {
    void useViewModeStore.persist.rehydrate();
  }, []);

  const mode = mounted ? stored ?? initial : initial;
  const setMode = React.useCallback(
    (next: V) => setModeRaw(key, next),
    [setModeRaw, key],
  );

  return [mode, setMode];
}

/* ─────────────────────────── Component ─────────────────────────── */

/**
 * ปุ่ม icon เดียวกดแล้วสลับ card ↔ table (แบบ Google Drive): แสดง icon ของ
 * มุมมอง "ปลายทาง" ที่จะได้เมื่อกด — segmented control เดิมกินที่จน toolbar
 * มือถือต้องหักเป็นสองแถว
 */
export function ViewToggle({
  value,
  onChange,
  className,
}: {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  className?: string;
}) {
  const next: ViewMode = value === "card" ? "table" : "card";
  const label = next === "table" ? "สลับเป็นมุมมองตาราง" : "สลับเป็นมุมมองการ์ด";
  const Icon = next === "table" ? Table2 : LayoutGrid;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => onChange(next)}
      className={cn(
        "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.96]",
        className,
      )}
    >
      {/* key ตาม view ให้ icon เด้งสั้นๆ ตอนสลับ — ยืนยันว่ากดติดแล้ว */}
      <motion.span
        key={value}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className="grid place-items-center"
      >
        <Icon className="size-4" aria-hidden />
      </motion.span>
    </button>
  );
}
