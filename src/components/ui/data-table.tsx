"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
  MoreHorizontal,
  Pencil,
  Settings2,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { type ViewMode } from "@/components/ui/view-toggle";
import {
  FilterMenu,
  type FilterGroup,
  type FilterOption,
} from "@/components/ui/filter-menu";
import {
  FROZEN_CELL_CLASS,
  FROZEN_CONTENT_CLASS,
  FROZEN_HEAD_CLASS,
  FROZEN_ROW_CLASS,
  STICKY_ACTION_POS,
  stickyLeftPos,
} from "@/components/ui/data-table-action-column";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ─────────────────────────── Types ─────────────────────────── */

export type ColumnAlign = "left" | "center" | "right";

export interface ColumnDef<T> {
  /** Stable identifier; also used as the sort key. */
  id: string;
  /** Header content — string or node. Plain strings get the small-caps treatment. */
  header: React.ReactNode;
  /** Custom cell renderer. Falls back to `accessor` (or empty) when omitted. */
  cell?: (row: T) => React.ReactNode;
  /** Raw value used for sorting/searching this column. */
  accessor?: (row: T) => string | number;
  /** Enable click-to-sort on this column (also needs table-level `sortable`). */
  sortable?: boolean;
  align?: ColumnAlign;
  /** Extra classes for every body cell in this column. */
  className?: string;
  /** Extra classes for the header cell. */
  headerClassName?: string;
  /** Fixed column width, e.g. "3rem" / "20%". */
  width?: string;
  /**
   * Offer this column in the `columnToggle` picker. Default `true`. Set `false`
   * for columns the row is unreadable without (e.g. the name column).
   */
  hideable?: boolean;
}

/**
 * A declarative filter rendered into the built-in toolbar. Pages describe *what*
 * to filter by; DataTable owns the control and applies the filter internally, so
 * filtering composes with the search, sort, pagination and selection it already
 * owns. Pre-filtering `data` in the page instead would fight all four.
 */
export interface DataTableFilter<T> {
  id: string;
  /** Group heading in the filter menu. */
  label?: string;
  /**
   * Maps a row to the value(s) this filter matches against — an array for
   * one-to-many fields (e.g. tags). A row matches when any of its values is
   * among the selected ones.
   */
  accessor: (row: T) => string | string[] | null | undefined;
  /** Selectable values. For `single`, the "all" entry is prepended for you. */
  options: FilterOption[];
  /** `single` (default) renders radios, `multi` renders checkboxes. */
  type?: "single" | "multi";
  /** `single` only: the value meaning "no filter". Default `"__all__"`. */
  allValue?: string;
  /** `single` only: label for the "all" entry. Default "ทั้งหมด". */
  allLabel?: string;
}

/** Current selection per filter id: a string for `single`, an array for `multi`. */
export type FilterValues = Record<string, string | string[]>;

/**
 * Per-row edit/delete actions rendered in a trailing column. Prefer this over
 * hand-rolling a "..." menu in each page.
 * - variant "inline" (default): edit + delete icon buttons shown directly.
 * - variant "menu": a "…" dropdown with แก้ไข / ลบ items.
 */
export interface RowActions<T> {
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  /** Extra custom action nodes appended after edit/delete (both variants). */
  extra?: (row: T) => React.ReactNode;
  variant?: "inline" | "menu";
  editLabel?: string;
  deleteLabel?: string;
  /** Hide the edit action for a specific row (e.g. system/locked rows). */
  canEdit?: (row: T) => boolean;
  /** Hide the delete action for a specific row. */
  canDelete?: (row: T) => boolean;
  /** Header label for the actions column (default: empty). */
  header?: React.ReactNode;
}

export interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  /** Trailing per-row edit/delete column. */
  rowActions?: RowActions<T>;
  getRowKey?: (row: T, index: number) => React.Key;
  onRowClick?: (row: T) => void;
  /** Extra classes per data row (e.g. dim deactivated rows). Default: none. */
  rowClassName?: (row: T) => string | undefined;
  /** Master switch for column sorting (per-column still needs `sortable`). */
  sortable?: boolean;
  /** Show the built-in search box in the toolbar. */
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Column ids whose `accessor` feeds the search. Defaults to all columns with an accessor. */
  searchKeys?: string[];
  /**
   * Declarative filters rendered as a <FilterMenu> in the built-in toolbar.
   * Uncontrolled by default; pass `filterValues` + `onFilterChange` to control.
   */
  filters?: DataTableFilter<T>[];
  /** Controlled filter selection. Omit for internal state. */
  filterValues?: FilterValues;
  /** Required to control `filterValues`. Called with the changed filter's id. */
  onFilterChange?: (id: string, value: string | string[]) => void;
  /**
   * Show the "คอลัมน์" picker so users can hide columns (those not marked
   * `hideable: false`). Default off — it adds a control to the toolbar.
   * Uncontrolled by default; pass `hiddenColumnIds` + `onHiddenColumnIdsChange`
   * to control.
   */
  columnToggle?: boolean;
  /** Controlled hidden-column ids. Omit for internal state. */
  hiddenColumnIds?: string[];
  /** Required to control `hiddenColumnIds`. */
  onHiddenColumnIdsChange?: (ids: string[]) => void;
  /**
   * Right-aligned toolbar slot for page actions (e.g. an "add" button). The
   * built-in search, filters and column picker sit to its left; prefer
   * `filters` over hand-rolling filter controls in here.
   */
  toolbar?: React.ReactNode;
  /** Client-side pagination — rows per page. Omit to show everything. */
  pageSize?: number;
  /**
   * On mobile (below `lg`), swap the page-button pager for infinite scroll:
   * rows accumulate `pageSize` at a time as a bottom sentinel scrolls into view.
   * Desktop keeps the pager unchanged. No effect without `pageSize`. Because the
   * demo data is already in memory this reveals more rows rather than fetching;
   * the seam is the same one a server-fetch would hook into.
   */
  mobileInfiniteScroll?: boolean;
  /** Custom empty state. Defaults to a lucide icon + Thai message. */
  emptyState?: React.ReactNode;
  /** Tighter row padding for data-dense tables. */
  dense?: boolean;
  /** Keep the header visible while the body scrolls. */
  stickyHeader?: boolean;
  /**
   * Freeze the first column (sticky `left-0`) so it stays visible while the rest
   * of the row scrolls horizontally inside the existing `overflow-x-auto` wrapper.
   * The frozen `<th>`/`<td>` get a solid background (`bg-muted`/`bg-card`) + a
   * right divider. Backward-compatible: default off — no visual change otherwise.
   *
   * @deprecated Prefer {@link DataTableProps.stickyColumns}. Kept as an alias:
   * `stickyFirstColumn` is treated as `stickyColumns = 1`. If both are set,
   * `stickyColumns` wins.
   */
  stickyFirstColumn?: boolean;
  /**
   * Freeze the first N *data* columns (sticky-left) so they stay visible while the
   * rest of the row scrolls horizontally. `0` (default) = off; `1` matches
   * `stickyFirstColumn`. The last frozen column gets the right divider.
   *
   * Each frozen column's CSS `left` is the cumulative sum of the `width` of the
   * frozen columns before it — so freezing **more than one** column REQUIRES an
   * explicit `width` on every frozen column except the last. Widths in `px`/`rem`
   * are supported; if a needed width is missing or non-parseable, the table falls
   * back to freezing only the first column (and `console.warn`s once).
   *
   * The selection checkbox column (`selectable`) is NOT frozen — `stickyColumns`
   * counts data columns only, matching the prior `stickyFirstColumn` behavior.
   */
  stickyColumns?: number;
  /**
   * Freeze the trailing `rowActions` column against the right edge. Default on,
   * matching the behaviour every current caller already gets. Turn off for a
   * table whose actions should scroll away with the rest of the row.
   */
  frozenActions?: boolean;
  /** Renders skeleton rows instead of data. */
  loading?: boolean;
  className?: string;
  /**
   * Opt-in multi-select. When true, a leading checkbox column is rendered:
   * the header toggles select-all of the currently-visible (filtered) rows and
   * each row has its own checkbox. Selection is tracked by `getRowKey` — provide
   * a stable one when enabling this. Backward-compatible: default off, so every
   * existing table is untouched.
   */
  selectable?: boolean;
  /** Called with the selected row objects whenever the selection changes. */
  onSelectionChange?: (rows: T[]) => void;
  /**
   * Render slot for a bulk-action toolbar, invoked with the currently selected
   * rows and a `clear()` callback. Only rendered while `selectable` is on;
   * typically returns a <BulkActionBar> which hides itself at zero selection.
   */
  bulkBar?: (selected: T[], clear: () => void) => React.ReactNode;
  /**
   * Opt-in card view. Provide `cardRender` and DataTable shows a card/table
   * ViewToggle in the toolbar; in card mode it renders the SAME
   * filtered → searched → sorted → paginated rows as cards, so search, filters,
   * selection, the bulk bar and pagination all keep working. Control the active
   * view with `view` + `onViewChange`. Default off — tables are unaffected.
   */
  cardRender?: (
    row: T,
    ctx: { selected: boolean; toggleSelected: () => void; index: number },
  ) => React.ReactNode;
  /** Active view when `cardRender` is set. Default `"table"`. */
  view?: ViewMode;
  /** Required to switch views — renders the toggle when both are present. */
  onViewChange?: (view: ViewMode) => void;
  /**
   * Suppress the built-in card/table tab bar while still honouring `view` to
   * pick the body. For a page that owns its own tab bar (e.g. adding a third
   * "docs" tab alongside card/table) so it can drive this table's `view` without
   * showing a duplicate control. The search/filter/column row still renders.
   */
  hideViewTabs?: boolean;
  /** Grid classes for the card view. Responsive 2/3/4-up by default. */
  cardGridClassName?: string;
}

type SortDir = "asc" | "desc" | null;

const alignClass: Record<ColumnAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

/**
 * Parse a column `width` into pixels for cumulative sticky-left offsets.
 * Supports `px` and `rem` (1rem = 16px). Returns `null` for percentage or any
 * other non-fixed unit so callers can fall back gracefully.
 */
function parseWidthPx(width: string | undefined): number | null {
  if (!width) return null;
  const m = /^\s*([\d.]+)\s*(px|rem)\s*$/.exec(width);
  if (!m) return null;
  const value = parseFloat(m[1]);
  if (!Number.isFinite(value)) return null;
  return m[2] === "rem" ? value * 16 : value;
}

/**
 * Resolve how many leading columns actually freeze and each one's cumulative
 * `left` offset (px). Freezing >1 column needs a parseable `width` on every
 * frozen column except the last; a missing width falls back to freezing only
 * the first column and flags `needsWidthWarn` so the caller can warn once.
 */
function computeFrozenColumns<T>(
  requestedFrozen: number,
  columns: ColumnDef<T>[],
): { frozenCount: number; frozenLefts: number[]; needsWidthWarn: boolean } {
  if (requestedFrozen <= 1) {
    return {
      frozenCount: requestedFrozen,
      frozenLefts: requestedFrozen === 1 ? [0] : [],
      needsWidthWarn: false,
    };
  }
  // left offset of frozen col i = Σ widths of frozen cols before it.
  const lefts: number[] = [0];
  let acc = 0;
  for (let i = 0; i < requestedFrozen - 1; i++) {
    const w = parseWidthPx(columns[i].width);
    if (w == null) {
      return { frozenCount: 1, frozenLefts: [0], needsWidthWarn: true };
    }
    acc += w;
    lefts.push(acc);
  }
  return { frozenCount: requestedFrozen, frozenLefts: lefts, needsWidthWarn: false };
}

/**
 * True below `breakpointPx` (default the `lg` boundary). Hydration-safe: returns
 * `false` on the server and the first client render, then updates after mount —
 * so it never causes a mismatch, it only flips post-hydration.
 */
function useIsMobile(breakpointPx = 1024): boolean {
  const [isMobile, setIsMobile] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [breakpointPx]);
  return isMobile;
}

/** Sentinel for a single-select filter's "no filter applied" entry. */
const ALL_VALUE = "__all__";

function filterAllValue<T>(f: DataTableFilter<T>): string {
  return f.allValue ?? ALL_VALUE;
}

/** The selection a filter starts on, and falls back to when unset. */
function defaultFilterValue<T>(f: DataTableFilter<T>): string | string[] {
  return f.type === "multi" ? [] : filterAllValue(f);
}

function isFilterActive<T>(
  f: DataTableFilter<T>,
  value: string | string[],
): boolean {
  return Array.isArray(value) ? value.length > 0 : value !== filterAllValue(f);
}

function filterMatches<T>(
  f: DataTableFilter<T>,
  value: string | string[],
  row: T,
): boolean {
  const raw = f.accessor(row);
  if (raw == null) return false;
  const rowValues = Array.isArray(raw) ? raw : [raw];
  const wanted = Array.isArray(value) ? value : [value];
  return rowValues.some((v) => wanted.includes(v));
}

/* ─────────────────────────── Component ─────────────────────────── */

export function DataTable<T>({
  columns,
  data,
  rowActions,
  getRowKey,
  onRowClick,
  rowClassName,
  sortable = false,
  searchable = false,
  searchPlaceholder = "ค้นหา",
  searchKeys,
  filters,
  filterValues,
  onFilterChange,
  columnToggle = false,
  hiddenColumnIds,
  onHiddenColumnIdsChange,
  toolbar,
  pageSize,
  emptyState,
  dense = false,
  stickyHeader = false,
  stickyFirstColumn = false,
  stickyColumns,
  mobileInfiniteScroll = false,
  frozenActions = true,
  loading = false,
  className,
  selectable = false,
  onSelectionChange,
  bulkBar,
  cardRender,
  view = "table",
  onViewChange,
  hideViewTabs = false,
  cardGridClassName,
}: DataTableProps<T>) {
  const [query, setQuery] = React.useState("");
  const [sortId, setSortId] = React.useState<string | null>(null);
  const [sortDir, setSortDir] = React.useState<SortDir>(null);
  const [page, setPage] = React.useState(0);
  const [selectedKeys, setSelectedKeys] = React.useState<Set<React.Key>>(
    () => new Set(),
  );
  const [internalFilters, setInternalFilters] = React.useState<FilterValues>(
    () => ({}),
  );
  // Tracked as HIDDEN rather than visible ids so a column added later shows up
  // by default, with no effect needed to sync state against `columns`.
  const [internalHidden, setInternalHidden] = React.useState<Set<string>>(
    () => new Set(),
  );
  // Floating action column: pin the trailing actions column to the right and
  // show a left "floating" shadow ONLY when the table overflows horizontally
  // (so narrow, non-scrolling tables look exactly as before).
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [actionsFloating, setActionsFloating] = React.useState(false);

  // Infinite-scroll (mobile only): how many rows are revealed so far. The sentinel
  // is tracked as STATE (callback ref) not useRef, so the observer re-binds when
  // the node changes — e.g. when this table instance is reused across a tab switch
  // and the footer/sentinel is a different element than before.
  const isMobile = useIsMobile();
  const [mobileCount, setMobileCount] = React.useState(pageSize ?? 0);
  const [sentinelEl, setSentinelEl] = React.useState<HTMLDivElement | null>(null);

  const rowKey = React.useCallback(
    (row: T, index: number): React.Key =>
      getRowKey ? getRowKey(row, index) : index,
    [getRowKey],
  );

  const columnById = React.useMemo(() => {
    const map = new Map<string, ColumnDef<T>>();
    for (const c of columns) map.set(c.id, c);
    return map;
  }, [columns]);

  // ── column visibility ──
  const hidden = React.useMemo(
    () => (hiddenColumnIds ? new Set(hiddenColumnIds) : internalHidden),
    [hiddenColumnIds, internalHidden],
  );
  // A column can only be hidden if it opted in, so `hideable: false` still shows
  // even if a stale id lingers in a controlled `hiddenColumnIds`.
  const visibleColumns = React.useMemo(
    () =>
      columns.filter((c) => c.hideable === false || !hidden.has(c.id)),
    [columns, hidden],
  );
  const visibleColumnIds = React.useMemo(
    () => new Set(visibleColumns.map((c) => c.id)),
    [visibleColumns],
  );

  const toggleColumn = (id: string) => {
    const next = new Set(hidden);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    if (onHiddenColumnIdsChange) onHiddenColumnIdsChange([...next]);
    else setInternalHidden(next);
  };

  // ── frozen (sticky-left) columns ──
  // `stickyColumns` wins over the `stickyFirstColumn` alias when set. Counted
  // over the VISIBLE columns, so hiding a frozen column promotes the next one
  // rather than leaving a gap at the left edge.
  const requestedFrozen = Math.max(
    0,
    Math.min(
      stickyColumns ?? (stickyFirstColumn ? 1 : 0),
      visibleColumns.length,
    ),
  );
  const { frozenCount, frozenLefts, needsWidthWarn } = computeFrozenColumns(
    requestedFrozen,
    visibleColumns,
  );

  const warnedWidthRef = React.useRef(false);
  React.useEffect(() => {
    if (needsWidthWarn && !warnedWidthRef.current) {
      warnedWidthRef.current = true;
      console.warn(
        "[DataTable] stickyColumns > 1 needs an explicit px/rem `width` on each frozen column; falling back to freezing only the first column.",
      );
    }
  }, [needsWidthWarn]);

  // ── filters ──
  const activeFilterValues = filterValues ?? internalFilters;
  const resolveFilter = React.useCallback(
    (f: DataTableFilter<T>) => activeFilterValues[f.id] ?? defaultFilterValue(f),
    [activeFilterValues],
  );

  const setFilterValue = (id: string, value: string | string[]) => {
    setPage(0);
    if (onFilterChange) onFilterChange(id, value);
    else setInternalFilters((prev) => ({ ...prev, [id]: value }));
  };

  const filtered = React.useMemo(() => {
    const active = (filters ?? [])
      .map((f) => ({ f, value: resolveFilter(f) }))
      .filter(({ f, value }) => isFilterActive(f, value));
    if (active.length === 0) return data;
    // Across filters AND, within one filter OR (handled by filterMatches).
    return data.filter((row) =>
      active.every(({ f, value }) => filterMatches(f, value, row)),
    );
  }, [data, filters, resolveFilter]);

  // ── search ──
  const searched = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchable || q === "") return filtered;
    // Hidden columns drop out of the search: matching on text the user cannot
    // see reads as a phantom result.
    const keyCols = (
      searchKeys
        ? searchKeys.map((k) => columnById.get(k)).filter(Boolean)
        : columns.filter((c) => c.accessor)
    ).filter((c) => c && visibleColumnIds.has(c.id)) as ColumnDef<T>[];
    if (keyCols.length === 0) return filtered;
    return filtered.filter((row) =>
      keyCols.some((c) => {
        const v = c.accessor?.(row);
        return v != null && String(v).toLowerCase().includes(q);
      }),
    );
  }, [
    filtered,
    query,
    searchable,
    searchKeys,
    columns,
    columnById,
    visibleColumnIds,
  ]);

  // ── sort ──
  const sorted = React.useMemo(() => {
    if (!sortable || !sortId || !sortDir) return searched;
    // A hidden column's sort goes inert rather than being cleared: its header is
    // gone so the user could not undo it, but re-showing the column restores it.
    if (!visibleColumnIds.has(sortId)) return searched;
    const col = columnById.get(sortId);
    if (!col?.accessor) return searched;
    const accessor = col.accessor;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...searched].sort((a, b) => {
      const av = accessor(a);
      const bv = accessor(b);
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * dir;
      }
      return String(av).localeCompare(String(bv), "th") * dir;
    });
  }, [searched, sortable, sortId, sortDir, columnById, visibleColumnIds]);

  // ── pagination ──
  const total = sorted.length;
  const pageCount = pageSize ? Math.max(1, Math.ceil(total / pageSize)) : 1;
  const safePage = Math.min(page, pageCount - 1);

  // reset to first page when filters/sort shrink the dataset below current page
  if (page > pageCount - 1) setPage(0);

  const paged = React.useMemo(() => {
    if (!pageSize) return sorted;
    const start = safePage * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, pageSize, safePage]);

  // ── infinite scroll (mobile) ──
  const infinite = Boolean(mobileInfiniteScroll && pageSize && isMobile);
  // Restart the accumulation whenever the result set changes (filter/search/sort
  // or a row removed) so we never show a stale, mid-scroll slice of old data.
  // Adjusted during render (not in an effect) so the reset lands in the same pass.
  const [prevMobileDeps, setPrevMobileDeps] = React.useState<{
    pageSize: number | undefined;
    sorted: T[];
  }>({ pageSize, sorted });
  if (prevMobileDeps.pageSize !== pageSize || prevMobileDeps.sorted !== sorted) {
    setPrevMobileDeps({ pageSize, sorted });
    setMobileCount(pageSize ?? 0);
  }
  // The rows actually rendered: an accumulating head in infinite mode, else the page.
  const rows = infinite ? sorted.slice(0, mobileCount) : paged;
  // Reveal the next chunk when the bottom sentinel scrolls near the viewport.
  React.useEffect(() => {
    if (!infinite || !sentinelEl) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setMobileCount((c) => Math.min(c + (pageSize ?? 0), total));
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(sentinelEl);
    return () => io.disconnect();
    // rows.length re-arms the observer after a chunk loads so it keeps pulling
    // while the sentinel is still within range; sentinelEl re-binds on node swaps.
  }, [infinite, pageSize, total, rows.length, sentinelEl]);

  // ── floating actions: track horizontal overflow ──
  const hasActions = Boolean(rowActions);
  const frozenActionsOn = hasActions && frozenActions;
  React.useEffect(() => {
    const outer = scrollRef.current;
    if (!outer || !frozenActionsOn) return;
    // <Table> renders its OWN `overflow-x-auto` container, and that inner
    // element is what actually scrolls horizontally (and what the frozen cells
    // resolve `right: 0` against). This div stays at its parent's width and so
    // never reports overflow — measuring it leaves the shadow permanently off.
    const el =
      outer.querySelector<HTMLElement>('[data-slot="table-container"]') ?? outer;
    const measure = () =>
      setActionsFloating(el.scrollWidth > el.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
    // re-measure when the rendered content can change the scroll width
  }, [frozenActionsOn, rows, visibleColumns, dense, loading, selectable]);

  // ── selection ──
  // Keys of the currently-visible (filtered + sorted) rows — the target of the
  // header select-all, so filtering narrows what "all" means.
  const visibleKeys = React.useMemo(
    () => sorted.map((row, i) => rowKey(row, i)),
    [sorted, rowKey],
  );
  const selectedRows = React.useMemo(
    () => data.filter((row, i) => selectedKeys.has(rowKey(row, i))),
    [data, selectedKeys, rowKey],
  );
  const allVisibleSelected =
    visibleKeys.length > 0 && visibleKeys.every((k) => selectedKeys.has(k));
  const someVisibleSelected = visibleKeys.some((k) => selectedKeys.has(k));

  const clearSelection = React.useCallback(() => setSelectedKeys(new Set()), []);

  const toggleAllVisible = () => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const k of visibleKeys) next.delete(k);
      } else {
        for (const k of visibleKeys) next.add(k);
      }
      return next;
    });
  };

  const toggleRow = (key: React.Key) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Notify the parent when the selection changes without depending on the
  // callback identity (avoids loops when passed inline).
  const onSelectionChangeRef = React.useRef(onSelectionChange);
  React.useEffect(() => {
    onSelectionChangeRef.current = onSelectionChange;
  });
  React.useEffect(() => {
    onSelectionChangeRef.current?.(selectedRows);
  }, [selectedRows]);

  const onSort = (col: ColumnDef<T>) => {
    if (!sortable || !col.sortable || !col.accessor) return;
    if (sortId !== col.id) {
      setSortId(col.id);
      setSortDir("asc");
      return;
    }
    // 3-state cycle: asc → desc → none
    if (sortDir === "asc") setSortDir("desc");
    else if (sortDir === "desc") {
      setSortId(null);
      setSortDir(null);
    } else setSortDir("asc");
  };

  const cellPad = dense ? "px-3 py-1.5" : "px-4 py-2.5";
  const headPad = dense ? "px-3 py-2" : "px-4 py-2.5";
  // The row-actions column is desktop-only: edit/delete are pointer-precise
  // affordances, and on a phone the frozen column eats width a touch screen
  // can't spare. Below lg the whole column (head + body + skeleton) is display:
  // none; the row itself stays tappable (onRowClick → detail/edit page). Applied
  // to every table for one consistent behaviour across the app.
  const actionColHidden = "hidden lg:table-cell";
  // Card view: same data pipeline, cards instead of rows. The column picker is
  // table-only (cards have no columns), so it hides while in card mode.
  const canCard = Boolean(cardRender);
  const cardMode = canCard && view === "card";
  const hideableColumns = columns.filter((c) => c.hideable !== false);
  const showColumnMenu = columnToggle && hideableColumns.length > 0 && !cardMode;
  const showFilters = Boolean(filters?.length);
  const showToolbar = searchable || toolbar || showFilters || showColumnMenu || canCard;
  const isEmpty = !loading && rows.length === 0;
  const colCount =
    visibleColumns.length + (hasActions ? 1 : 0) + (selectable ? 1 : 0);

  const filterGroups: FilterGroup[] = (filters ?? []).map((f) => {
    const value = resolveFilter(f);
    if (f.type === "multi") {
      return {
        id: f.id,
        label: f.label,
        type: "multi",
        values: Array.isArray(value) ? value : [],
        onValuesChange: (next) => setFilterValue(f.id, next),
        options: f.options,
      };
    }
    const allValue = filterAllValue(f);
    return {
      id: f.id,
      label: f.label,
      value: typeof value === "string" ? value : allValue,
      onChange: (next) => setFilterValue(f.id, next),
      inactiveValue: allValue,
      options: [{ value: allValue, label: f.allLabel ?? "ทั้งหมด" }, ...f.options],
    };
  });

  // Shared pager controls — same instance styled for both the bordered table
  // footer and the card view's plain row below the grid.
  const pagerControls =
    pageSize && total > pageSize && !loading ? (
      <>
        <p className="text-xs text-muted-foreground tabular-nums">
          {total === 0
            ? "ไม่มีรายการ"
            : `${safePage * pageSize + 1}–${Math.min(
                (safePage + 1) * pageSize,
                total,
              )} จาก ${total}`}
        </p>
        <div className="flex items-center gap-1">
          <PagerButton
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
            aria-label="หน้าก่อนหน้า"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </PagerButton>
          <span className="px-1 text-xs text-muted-foreground tabular-nums">
            {safePage + 1} / {pageCount}
          </span>
          <PagerButton
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={safePage >= pageCount - 1}
            aria-label="หน้าถัดไป"
          >
            <ChevronRight className="size-4" aria-hidden />
          </PagerButton>
        </div>
      </>
    ) : null;

  // Mobile infinite-scroll footer: a status line plus the intersection sentinel
  // that pulls in the next chunk. Only meaningful when there's more than one page.
  const infiniteFooter =
    infinite && pageSize && total > pageSize ? (
      <div className="space-y-1.5 px-1 py-2.5">
        <p className="text-center text-xs text-muted-foreground tabular-nums">
          {rows.length < total
            ? `แสดง ${rows.length} จาก ${total}`
            : `แสดงครบ ${total} รายการ`}
        </p>
        {rows.length < total && (
          <div
            ref={setSentinelEl}
            className="flex items-center justify-center gap-2 py-1 text-xs text-muted-foreground"
          >
            <Loader2 className="size-4 animate-spin" aria-hidden />
            กำลังโหลดเพิ่ม…
          </div>
        )}
      </div>
    ) : null;

  return (
    <div className={cn("space-y-3", className)}>
      {showToolbar && (
        <>
          {/* มุมมอง card/table เป็น underline tabs แบบหน้า drive และ sticky
              ใต้ header nav — ปุ่ม action ของหน้า (เช่น สร้าง) เกาะขวาบนแถบ
              เดียวกันเหมือนปุ่มนายจ้างของ drive */}
          {canCard && onViewChange && !hideViewTabs ? (
            <div className="sticky top-16 z-10 -mx-4 border-b border-border/60 bg-background/80 px-4 shadow-[0_10px_14px_-12px_rgba(58,42,26,0.3)] backdrop-blur supports-[backdrop-filter]:bg-background/60 lg:mx-0 lg:px-0">
              <div className="flex items-end">
                {(
                  [
                    { key: "card", label: "การ์ด" },
                    { key: "table", label: "ตาราง" },
                  ] as const
                ).map((tab) => {
                  const active = view === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onViewChange(tab.key)}
                      className={cn(
                        "relative px-4 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "text-rust"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tab.label}
                      {active && (
                        <span
                          aria-hidden
                          className="absolute inset-x-3 bottom-0 h-0.5 rounded-t-full bg-rust"
                        />
                      )}
                    </button>
                  );
                })}
                {toolbar ? (
                  <div className="mb-1.5 ml-auto flex items-center gap-1.5">
                    {toolbar}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {/* ค้นหา + filter/คอลัมน์ อยู่บรรทัดเดียวกันทุกจอ */}
          <div className="flex items-center gap-2">
            {searchable ? (
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(0);
                  }}
                  placeholder={searchPlaceholder}
                  className="pl-9"
                  aria-label={searchPlaceholder}
                />
              </div>
            ) : null}
            {showFilters && <FilterMenu groups={filterGroups} />}
            {showColumnMenu && (
              <ColumnMenu
                columns={hideableColumns}
                hidden={hidden}
                onToggle={toggleColumn}
                visibleCount={visibleColumns.length}
                totalCount={columns.length}
              />
            )}
            {/* หน้าไม่มีแถบ tabs (ไม่มีโหมดการ์ด หรือ hideViewTabs): action ค้างขวาแถวค้นหาแทน */}
            {!(canCard && onViewChange && !hideViewTabs) && toolbar ? (
              <div className="ml-auto flex items-center gap-2">{toolbar}</div>
            ) : null}
          </div>
        </>
      )}

      {cardMode ? (
        <div className="space-y-4">
          {loading ? (
            <div
              className={cn(
                "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4",
                cardGridClassName,
              )}
            >
              {Array.from({ length: pageSize ?? 8 }).map((_, i) => (
                <Skeleton
                  key={`sk-card-${i}`}
                  className="aspect-[7/10] w-full rounded-2xl"
                />
              ))}
            </div>
          ) : isEmpty ? (
            <div className="rounded-xl border border-border/70 bg-card">
              {emptyState ?? <DefaultEmpty />}
            </div>
          ) : (
            <div
              className={cn(
                "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4",
                cardGridClassName,
              )}
            >
              {rows.map((row, i) => {
                const key = rowKey(row, i);
                const selected = selectable && selectedKeys.has(key);
                return (
                  <React.Fragment key={key}>
                    {cardRender!(row, {
                      selected: Boolean(selected),
                      toggleSelected: () => toggleRow(key),
                      index: i,
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          )}
          {infinite
            ? infiniteFooter
            : pagerControls && (
                <div className="flex items-center justify-between gap-3 px-1">
                  {pagerControls}
                </div>
              )}
        </div>
      ) : (
      <div
        className={cn(
          "overflow-hidden rounded-lg border border-border/70 bg-card shadow-soft",
        )}
      >
        <div ref={scrollRef} className="w-full">
          <Table
            containerClassName={cn(
              // Infinite scroll lets the page itself scroll (so the sentinel meets
              // the viewport), so drop the inner max-height cap in that mode.
              stickyHeader && !infinite && "max-h-[70vh] overflow-y-auto",
            )}
          >
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {selectable && (
                  <TableHead
                    scope="col"
                    style={{ width: "1%" }}
                    className={cn(
                      "bg-muted/60",
                      headPad,
                      stickyHeader &&
                        "sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-muted/70",
                    )}
                  >
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={allVisibleSelected}
                        indeterminate={someVisibleSelected && !allVisibleSelected}
                        onCheckedChange={toggleAllVisible}
                        disabled={visibleKeys.length === 0}
                        aria-label="เลือกทั้งหมด"
                      />
                    </div>
                  </TableHead>
                )}
                {visibleColumns.map((col, colIndex) => {
                  const align = col.align ?? "left";
                  const isFrozen = colIndex < frozenCount;
                  const isLastFrozen = colIndex === frozenCount - 1;
                  const isSorted = sortable && sortId === col.id && sortDir;
                  const canSort = sortable && col.sortable && col.accessor;
                  const ariaSort: React.AriaAttributes["aria-sort"] = isSorted
                    ? sortDir === "asc"
                      ? "ascending"
                      : "descending"
                    : canSort
                      ? "none"
                      : undefined;
                  return (
                    <TableHead
                      key={col.id}
                      scope="col"
                      aria-sort={ariaSort}
                      style={
                        isFrozen
                          ? stickyLeftPos(frozenLefts[colIndex], col.width)
                          : col.width
                            ? { width: col.width }
                            : undefined
                      }
                      className={cn(
                        "bg-muted/60 font-mono text-[0.65rem] font-medium uppercase tracking-[0.16em] text-muted-foreground",
                        headPad,
                        alignClass[align],
                        stickyHeader &&
                          "sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-muted/70",
                        isFrozen && `z-20 ${FROZEN_HEAD_CLASS}`,
                        isLastFrozen && "border-r border-border/70",
                        col.headerClassName,
                      )}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => onSort(col)}
                          className={cn(
                            // touch-target: the header label is ~20px tall by design;
                            // the utility only widens the tap area, and only on touch.
                            "touch-target group -mx-1 inline-flex items-center gap-1.5 rounded px-1 py-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            align === "right" && "flex-row-reverse",
                            align === "center" && "mx-auto",
                            isSorted && "text-foreground",
                            isFrozen && FROZEN_CONTENT_CLASS,
                          )}
                        >
                          <span>{col.header}</span>
                          <SortIcon
                            active={Boolean(isSorted)}
                            dir={sortDir}
                          />
                        </button>
                      ) : (
                        <span className={cn(isFrozen && FROZEN_CONTENT_CLASS)}>
                          {col.header}
                        </span>
                      )}
                    </TableHead>
                  );
                })}
                {hasActions && (
                  <TableHead
                    scope="col"
                    style={
                      frozenActionsOn
                        ? { ...STICKY_ACTION_POS, width: "1%" }
                        : { width: "1%" }
                    }
                    className={cn(
                      "bg-muted/60 text-right font-mono text-[0.65rem] font-medium uppercase tracking-[0.16em] text-muted-foreground",
                      headPad,
                      actionColHidden,
                      stickyHeader &&
                        "sticky top-0 z-10 backdrop-blur supports-[backdrop-filter]:bg-muted/70",
                      // corner cell: sits above both the frozen-left columns and the body
                      frozenActionsOn && `z-30 ${FROZEN_HEAD_CLASS}`,
                      frozenActionsOn && actionsFloating && "shadow-float-left",
                    )}
                  >
                    <span
                      className={cn(frozenActionsOn && FROZEN_CONTENT_CLASS)}
                    >
                      {rowActions?.header ?? (
                        <span className="sr-only">จัดการ</span>
                      )}
                    </span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-border/60 [&_tr:last-child]:border-0">
              {loading ? (
                Array.from({ length: pageSize ?? 6 }).map((_, r) => (
                  <TableRow key={`sk-${r}`} className="hover:bg-transparent">
                    {selectable && (
                      <TableCell className={cn(cellPad, "text-center")}>
                        <Skeleton className="mx-auto size-4" />
                      </TableCell>
                    )}
                    {visibleColumns.map((col, colIndex) => {
                      const isFrozen = colIndex < frozenCount;
                      const isLastFrozen = colIndex === frozenCount - 1;
                      return (
                      <TableCell
                        key={col.id}
                        style={
                          isFrozen
                            ? stickyLeftPos(frozenLefts[colIndex], col.width)
                            : undefined
                        }
                        className={cn(
                          cellPad,
                          alignClass[col.align ?? "left"],
                          isFrozen && `z-10 ${FROZEN_CELL_CLASS}`,
                          isLastFrozen && "border-r border-border/70",
                        )}
                      >
                        <Skeleton className="h-4 w-full max-w-[8rem]" />
                      </TableCell>
                      );
                    })}
                    {hasActions && (
                      <TableCell
                        style={frozenActionsOn ? STICKY_ACTION_POS : undefined}
                        className={cn(
                          cellPad,
                          "text-right",
                          actionColHidden,
                          frozenActionsOn && `z-10 ${FROZEN_CELL_CLASS}`,
                          frozenActionsOn &&
                            actionsFloating &&
                            "shadow-float-left",
                        )}
                      >
                        <Skeleton className="ml-auto h-4 w-12" />
                      </TableCell>
                    )}
                  </TableRow>
                ))
              ) : isEmpty ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={colCount} className="p-0">
                    {emptyState ?? <DefaultEmpty />}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, i) => {
                  const key = rowKey(row, i);
                  const isSelected = selectable && selectedKeys.has(key);
                  return (
                  <TableRow
                    key={key}
                    data-state={isSelected ? "selected" : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={cn(
                      // `group/row` drives the frozen cells' tint overlay.
                      FROZEN_ROW_CLASS,
                      "border-b border-border/55 transition-colors hover:bg-muted/50",
                      isSelected && "bg-primary/5 hover:bg-primary/10",
                      onRowClick && "cursor-pointer",
                      rowClassName?.(row),
                    )}
                  >
                    {selectable && (
                      <TableCell
                        className={cn("align-middle", cellPad)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center">
                          <Checkbox
                            checked={Boolean(isSelected)}
                            onCheckedChange={() => toggleRow(key)}
                            aria-label="เลือกแถวนี้"
                          />
                        </div>
                      </TableCell>
                    )}
                    {visibleColumns.map((col, colIndex) => {
                      const isFrozen = colIndex < frozenCount;
                      const isLastFrozen = colIndex === frozenCount - 1;
                      const content = renderCell(
                        col.cell ? col.cell(row) : col.accessor?.(row),
                      );
                      return (
                      <TableCell
                        key={col.id}
                        style={
                          isFrozen
                            ? stickyLeftPos(frozenLefts[colIndex], col.width)
                            : undefined
                        }
                        className={cn(
                          "align-middle text-foreground",
                          cellPad,
                          alignClass[col.align ?? "left"],
                          col.align === "right" && "tabular-nums",
                          isFrozen && `z-10 ${FROZEN_CELL_CLASS}`,
                          isLastFrozen && "border-r border-border/70",
                          col.className,
                        )}
                      >
                        {isFrozen ? (
                          <div className={FROZEN_CONTENT_CLASS}>{content}</div>
                        ) : (
                          content
                        )}
                      </TableCell>
                      );
                    })}
                    {rowActions && (
                      <TableCell
                        style={frozenActionsOn ? STICKY_ACTION_POS : undefined}
                        className={cn(
                          "align-middle text-right",
                          cellPad,
                          actionColHidden,
                          frozenActionsOn && `z-10 ${FROZEN_CELL_CLASS}`,
                          frozenActionsOn &&
                            actionsFloating &&
                            "shadow-float-left",
                        )}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div
                          className={cn(
                            frozenActionsOn && FROZEN_CONTENT_CLASS,
                          )}
                        >
                          <RowActionsCell row={row} actions={rowActions} />
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {infinite
          ? infiniteFooter && (
              <div className="border-t border-border/60 bg-muted/30">
                {infiniteFooter}
              </div>
            )
          : pagerControls && (
              <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/30 px-4 py-2.5">
                {pagerControls}
              </div>
            )}
      </div>
      )}

      {selectable && bulkBar?.(selectedRows, clearSelection)}
    </div>
  );
}

/* ─────────────────────────── Sub-parts ─────────────────────────── */

/** Render a cell's content, falling back to a muted em-dash for empty values. */
function renderCell(value: React.ReactNode): React.ReactNode {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground">—</span>;
  }
  return value;
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) {
    return (
      <ChevronsUpDown
        className="size-3.5 shrink-0 text-muted-foreground/60 transition-colors group-hover:text-muted-foreground"
        aria-hidden
      />
    );
  }
  return dir === "asc" ? (
    <ChevronUp className="size-3.5 shrink-0 text-rust" aria-hidden />
  ) : (
    <ChevronDown className="size-3.5 shrink-0 text-rust" aria-hidden />
  );
}

function ColumnMenu<T>({
  columns,
  hidden,
  onToggle,
  visibleCount,
  totalCount,
}: {
  columns: ColumnDef<T>[];
  hidden: Set<string>;
  onToggle: (id: string) => void;
  visibleCount: number;
  totalCount: number;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="group shrink-0"
          aria-label="เลือกคอลัมน์ที่แสดง"
          title="เลือกคอลัมน์ที่แสดง"
        >
          <Settings2 className="size-4" aria-hidden />
          {/* Icon-only by default; label + count reveal on hover/focus. */}
          <span className="hidden whitespace-nowrap group-hover:inline group-focus-visible:inline">
            คอลัมน์
          </span>
          <span className="hidden text-xs tabular-nums text-muted-foreground group-hover:inline group-focus-visible:inline">
            {visibleCount}/{totalCount}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          แสดงคอลัมน์
        </DropdownMenuLabel>
        {columns.map((col) => (
          <DropdownMenuCheckboxItem
            key={col.id}
            checked={!hidden.has(col.id)}
            // Keep the menu open so several columns can be toggled in one go.
            onSelect={(e) => e.preventDefault()}
            onCheckedChange={() => onToggle(col.id)}
          >
            <span className="flex-1">{col.header}</span>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function PagerButton({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-md border border-border/70 bg-background text-foreground transition-colors hover:bg-muted/70 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
        className,
      )}
      {...props}
    />
  );
}

function RowActionsCell<T>({
  row,
  actions,
}: {
  row: T;
  actions: RowActions<T>;
}) {
  const {
    onEdit,
    onDelete,
    extra,
    variant = "inline",
    editLabel = "แก้ไข",
    deleteLabel = "ลบ",
    canEdit,
    canDelete,
  } = actions;

  const showEdit = Boolean(onEdit) && (canEdit ? canEdit(row) : true);
  const showDelete = Boolean(onDelete) && (canDelete ? canDelete(row) : true);
  const extraNode = extra?.(row);
  if (!showEdit && !showDelete && !extraNode) return null;

  if (variant === "menu") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="ตัวเลือก"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {showEdit && (
            <DropdownMenuItem onSelect={() => onEdit?.(row)}>
              <Pencil className="size-4" aria-hidden />
              {editLabel}
            </DropdownMenuItem>
          )}
          {extraNode}
          {showDelete && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onDelete?.(row)}
            >
              <Trash2 className="size-4" aria-hidden />
              {deleteLabel}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  // inline (default): edit + delete icon buttons shown directly, no "…" menu.
  return (
    <div className="inline-flex items-center justify-end gap-0.5">
      {showEdit && (
        <button
          type="button"
          onClick={() => onEdit?.(row)}
          aria-label={editLabel}
          title={editLabel}
          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-rust focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          <Pencil className="size-4" aria-hidden />
        </button>
      )}
      {extraNode}
      {showDelete && (
        <button
          type="button"
          onClick={() => onDelete?.(row)}
          aria-label={deleteLabel}
          title={deleteLabel}
          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

function DefaultEmpty() {
  return (
    <EmptyState
      title="ไม่พบข้อมูล"
      description="ยังไม่มีรายการที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
    />
  );
}
