"use client";

import * as React from "react";

/* ─────────────────────────── Frozen column primitives ─────────────────────────── */

/**
 * Position for a frozen cell, deliberately an INLINE STYLE and never a Tailwind
 * class. `sticky` / `relative` / `absolute` all live in tailwind-merge's single
 * "position" group, so any position class merged in later — a caller's
 * `col.className`, a variant added to the cell — silently drops `sticky` and
 * un-freezes the column with no error. An inline style cannot be merged away.
 */
export const STICKY_ACTION_POS: React.CSSProperties = {
  position: "sticky",
  right: 0,
};

/** Sticky-left counterpart of {@link STICKY_ACTION_POS}; `left` is the cumulative offset. */
export function stickyLeftPos(
  left: number,
  width?: string,
): React.CSSProperties {
  return { position: "sticky", left, width };
}

/**
 * A frozen cell must paint an OPAQUE base to occlude the cells scrolling beneath
 * it, which also stops the row's semi-transparent hover tint from ever reaching
 * it — that is the colour seam at the frozen edge. These classes re-apply the
 * row's tints as an `::after` overlay on top of the opaque base, so the frozen
 * cell composites to exactly the same colour as the rest of the row.
 *
 * The tints must mirror <DataTable>'s row classes. `bg-muted` is the selected
 * tint because <TableRow>'s own `data-[state=selected]:bg-muted` outranks the
 * row's `bg-primary/5`. The selected+hover rule is spelled out separately: it
 * needs one more compound selector than the hover-only rule to win, matching how
 * the row itself keeps `bg-muted` while hovered.
 *
 * Requires `group/row` on the <TableRow>, and `relative z-1` on the cell's
 * content so it sits above the overlay.
 */
export const FROZEN_TINT_CLASS =
  "after:pointer-events-none after:absolute after:inset-0 after:z-0 after:transition-colors " +
  "group-hover/row:after:bg-muted/50 " +
  "group-data-[state=selected]/row:after:bg-muted " +
  "group-data-[state=selected]/row:group-hover/row:after:bg-muted";

/** Opaque base + tint overlay for a frozen body cell. */
export const FROZEN_CELL_CLASS = `bg-card ${FROZEN_TINT_CLASS}`;

/**
 * Frozen header cells cannot reuse the unfrozen `bg-muted/60`: over the table's
 * `bg-card` that composites to a lighter colour than an opaque `bg-muted`, which
 * shows as a seam. Painting `bg-muted/60` as an overlay on an opaque `bg-card`
 * base reproduces the unfrozen composite exactly.
 *
 * `supports-[backdrop-filter]:bg-card` is load-bearing, not redundant: with
 * `stickyHeader` the header also carries `supports-[backdrop-filter]:bg-muted/70`,
 * a DIFFERENT tailwind-merge group from plain `bg-card`, so it survives the merge
 * and would win at runtime — leaving the frozen head translucent and letting the
 * scrolling cells bleed through. Restating it in the same group drops it.
 */
export const FROZEN_HEAD_CLASS =
  "bg-card supports-[backdrop-filter]:bg-card " +
  "after:pointer-events-none after:absolute after:inset-0 after:z-0 after:bg-muted/60";

/** Lifts cell content above {@link FROZEN_TINT_CLASS}'s `::after` overlay. */
export const FROZEN_CONTENT_CLASS = "relative z-1";

/** Marks the <TableRow> as the hover/selected source for {@link FROZEN_TINT_CLASS}. */
export const FROZEN_ROW_CLASS = "group/row";
