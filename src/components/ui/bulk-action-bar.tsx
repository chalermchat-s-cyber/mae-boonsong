"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Floating bottom-center toolbar surfaced when rows are selected in a
 * `DataTable` (via its `selectable` / `bulkBar` props). Shows a live count, a
 * slot for context action buttons, and a "ล้าง" (clear) button. Renders nothing
 * at zero selection; slides up subtly via `motion/react`, respecting
 * `prefers-reduced-motion`.
 */
export function BulkActionBar({
  count,
  onClear,
  children,
  itemLabel = "รายการที่เลือก",
  clearLabel = "ล้าง",
  className,
}: {
  /** Number of selected rows. Bar is hidden when `count < 1`. */
  count: number;
  /** Clear the current selection. */
  onClear: () => void;
  /** Action buttons (e.g. เผยแพร่ / ซ่อน / ลบ). */
  children?: React.ReactNode;
  /** Suffix after the count, default "รายการที่เลือก". */
  itemLabel?: string;
  /** Clear-button label, default "ล้าง". */
  clearLabel?: string;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const offset = reduce ? 0 : 16;

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          initial={{ opacity: 0, y: offset }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: offset }}
          transition={{ duration: reduce ? 0 : 0.18, ease: "easeOut" }}
          className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
        >
          <div
            role="toolbar"
            aria-label="การจัดการที่เลือก"
            className={cn(
              "pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-2.5 shadow-lg",
              className,
            )}
          >
            <span className="text-sm font-medium text-foreground">
              <span className="tabular-nums">{count}</span> {itemLabel}
            </span>
            {children && (
              <>
                <span
                  className="h-5 w-px bg-border/70"
                  aria-hidden
                />
                <div className="flex flex-wrap items-center gap-2">
                  {children}
                </div>
              </>
            )}
            <span className="h-5 w-px bg-border/70" aria-hidden />
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
            >
              <X className="size-3.5" aria-hidden />
              {clearLabel}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
