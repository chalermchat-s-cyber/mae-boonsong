"use client";

import * as React from "react";
import { Check, Filter, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";

/* ─────────────────────────── Types ─────────────────────────── */

export interface FilterOption {
  value: string;
  label: string;
  /** Optional count shown as a trailing badge (e.g. unread total). */
  count?: number;
}

interface FilterGroupBase {
  id: string;
  label?: string;
  options: FilterOption[];
}

/**
 * A single-select filter group. The value equal to `inactiveValue`
 * (default: the first option's value) is treated as "no filter applied" and
 * does not light up the active indicator.
 */
export interface SingleFilterGroup extends FilterGroupBase {
  /** Omit for single-select; the discriminant is optional so existing callers stay valid. */
  type?: "single";
  value: string;
  onChange: (value: string) => void;
  /** Value considered "off" for the active-dot count. Defaults to options[0].value. */
  inactiveValue?: string;
}

/** A multi-select filter group. An empty `values` is "no filter applied". */
export interface MultiFilterGroup extends FilterGroupBase {
  type: "multi";
  values: string[];
  onValuesChange: (values: string[]) => void;
}

export type FilterGroup = SingleFilterGroup | MultiFilterGroup;

/* ─────────────────────────── Helpers ─────────────────────────── */

function OptionCount({ count }: { count?: number }) {
  if (count == null || count <= 0) return null;
  return (
    <span className="ml-2 inline-flex min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
      {count}
    </span>
  );
}

function groupIsActive(g: FilterGroup): boolean {
  if (g.type === "multi") return g.values.length > 0;
  const inactive = g.inactiveValue ?? g.options[0]?.value;
  return g.value !== inactive;
}

/** A single selectable row inside a group. Radio dot for single, check box for multi. */
function FilterRow({
  label,
  count,
  selected,
  multi,
  onSelect,
}: {
  label: string;
  count?: number;
  selected: boolean;
  multi: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
        selected ? "bg-primary/8 text-foreground" : "text-foreground hover:bg-muted/60",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-5 shrink-0 place-items-center border transition-colors",
          multi ? "rounded-[6px]" : "rounded-full",
          selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
        )}
      >
        {selected &&
          (multi ? (
            <Check className="size-3.5" strokeWidth={3} />
          ) : (
            <span className="size-2 rounded-full bg-primary-foreground" />
          ))}
      </span>
      <span className="flex-1 truncate">{label}</span>
      <OptionCount count={count} />
    </button>
  );
}

/* ─────────────────────────── Component ─────────────────────────── */

/**
 * Filter button that opens a right-side drawer of filter groups (single-select
 * radios and multi-select checkboxes). Central control used by every DataTable
 * toolbar, so all tables share one filter surface. The trigger shows a primary
 * badge with the number of groups currently narrowed (i.e. not on their
 * `inactiveValue`).
 */
export function FilterMenu({
  groups,
  label = "ตัวกรอง",
  className,
}: {
  groups: FilterGroup[];
  /** Accessible/visible trigger label. */
  label?: string;
  /** Accepted for backward compatibility; no longer used by the drawer. */
  align?: "start" | "center" | "end";
  className?: string;
}) {
  const activeCount = groups.reduce((n, g) => (groupIsActive(g) ? n + 1 : n), 0);
  const hasActive = activeCount > 0;

  const clearAll = () => {
    for (const g of groups) {
      if (g.type === "multi") {
        if (g.values.length > 0) g.onValuesChange([]);
      } else {
        const inactive = g.inactiveValue ?? g.options[0]?.value;
        if (inactive != null && g.value !== inactive) g.onChange(inactive);
      }
    }
  };

  return (
    <Drawer direction="right">
      <DrawerTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "group relative shrink-0",
            hasActive && "border-rust/50 text-rust",
            className,
          )}
          aria-label={label}
          title={label}
        >
          <Filter className="size-4" aria-hidden />
          {/* Icon-only by default; the label reveals on hover/focus. */}
          <span className="hidden whitespace-nowrap group-hover:inline group-focus-visible:inline">
            {label}
          </span>
          {hasActive && (
            <span
              className="ml-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-rust px-1 text-[11px] font-semibold leading-none text-bone"
              aria-hidden
            >
              {activeCount}
            </span>
          )}
        </Button>
      </DrawerTrigger>

      <DrawerContent className="w-full sm:max-w-sm">
        <DrawerHeader className="flex-row items-start justify-between gap-4 border-b border-border/60 text-left">
          <div className="min-w-0">
            <DrawerTitle className="flex items-center gap-2">
              <Filter className="size-4 text-rust" aria-hidden />
              {label}
            </DrawerTitle>
            <DrawerDescription>
              {hasActive
                ? `กำลังกรอง ${activeCount} กลุ่ม`
                : "เลือกเงื่อนไขเพื่อกรองรายการ"}
            </DrawerDescription>
          </div>
          <DrawerClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-1 -mt-1 shrink-0 text-muted-foreground"
              aria-label="ปิด"
            >
              <X className="size-4" aria-hidden />
            </Button>
          </DrawerClose>
        </DrawerHeader>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-4">
          {groups.map((group) => {
            return (
              <section key={group.id} className="space-y-1">
                {group.label && (
                  <p className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {group.label}
                  </p>
                )}
                {group.type === "multi"
                  ? group.options.map((opt) => {
                      const selected = group.values.includes(opt.value);
                      return (
                        <FilterRow
                          key={opt.value}
                          label={opt.label}
                          count={opt.count}
                          selected={selected}
                          multi
                          onSelect={() =>
                            group.onValuesChange(
                              selected
                                ? group.values.filter((v) => v !== opt.value)
                                : [...group.values, opt.value],
                            )
                          }
                        />
                      );
                    })
                  : group.options.map((opt) => (
                      <FilterRow
                        key={opt.value}
                        label={opt.label}
                        count={opt.count}
                        selected={group.value === opt.value}
                        multi={false}
                        onSelect={() => group.onChange(opt.value)}
                      />
                    ))}
              </section>
            );
          })}
        </div>

        <DrawerFooter className="flex-row gap-2 border-t border-border/60">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={clearAll}
            disabled={!hasActive}
          >
            ล้างตัวกรอง
          </Button>
          <DrawerClose asChild>
            <Button type="button" className="flex-1">
              ดูผลลัพธ์
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
