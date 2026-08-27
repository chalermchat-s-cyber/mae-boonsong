"use client";

import * as React from "react";
import { Boxes, ClipboardList, Package, Trash2 } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DataTable,
  type ColumnDef,
  type DataTableFilter,
} from "@/components/ui/data-table";
import type { CategoryDef } from "../../products-data";
// Type-only imports — the ledger itself runs server-side behind /api/admin/stock.
import type {
  MovementType,
  StockMovement,
  StockRow,
} from "@/lib/admin-store";

/** ใกล้หมด threshold — same cut-off the dashboard's low-stock list uses. */
const LOW_STOCK = 40;

function stockStatus(stock: number): { th: string; tone: string } {
  if (stock <= 0) return { th: "หมดสต๊อก", tone: "warning" };
  if (stock <= LOW_STOCK) return { th: "ใกล้หมด", tone: "warning" };
  return { th: "ปกติ", tone: "success" };
}

const MOVEMENT_TYPE: Record<
  MovementType,
  { th: string; tone: string; hint: string }
> = {
  in: { th: "รับเข้า", tone: "success", hint: "รับสินค้าเข้าคลัง (+)" },
  out: { th: "ตัดออก", tone: "warning", hint: "ตัดออก/เสียหาย/ตัวอย่าง (−)" },
  count: {
    th: "ปรับยอดนับจริง",
    tone: "info",
    hint: "กรอกจำนวนที่นับได้จริง — ระบบบันทึกส่วนต่างเป็น log",
  },
};

const buildColumns = (
  catLabel: (id: string) => string,
): ColumnDef<StockRow>[] => [
  {
    id: "product",
    header: "สินค้า",
    accessor: (r) => `${r.productName} ${r.productNameEn}`,
    sortable: true,
    hideable: false,
    width: "16rem",
    cell: (r) => (
      <div className="flex items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md border border-carbon/10 bg-bone">
          {r.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={r.image} alt="" className="size-full object-cover" />
          ) : (
            <Package className="size-4 text-stone" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-carbon">{r.productName}</p>
          <p className="truncate text-xs text-stone">{r.productNameEn}</p>
        </div>
      </div>
    ),
  },
  {
    id: "variant",
    header: "ตัวเลือก",
    accessor: (r) => r.variantName,
    sortable: true,
    cell: (r) => (
      <div className="leading-tight">
        <p className="font-mono text-xs text-carbon">{r.variantName}</p>
        {r.variantDetail && (
          <p className="text-[11px] text-stone">{r.variantDetail}</p>
        )}
      </div>
    ),
  },
  {
    id: "category",
    header: "หมวด",
    accessor: (r) => catLabel(r.category),
    sortable: true,
    cell: (r) => <span className="text-stone">{catLabel(r.category)}</span>,
  },
  {
    id: "stock",
    header: "คงเหลือ",
    accessor: (r) => r.stock,
    sortable: true,
    align: "right",
    cell: (r) => (
      <span
        className={
          r.stock <= LOW_STOCK ? "font-semibold text-rust" : "font-semibold"
        }
      >
        {r.stock}
      </span>
    ),
  },
  {
    id: "movements",
    header: "เคลื่อนไหว",
    accessor: (r) => r.movementCount,
    sortable: true,
    align: "center",
    cell: (r) =>
      r.movementCount > 0 ? (
        <span className="tabular-nums text-stone">{r.movementCount} รายการ</span>
      ) : (
        <span className="text-xs text-stone/60">ยังไม่มี log</span>
      ),
  },
  {
    id: "status",
    header: "สถานะ",
    accessor: (r) => stockStatus(r.stock).th,
    cell: (r) => {
      const s = stockStatus(r.stock);
      return <StatusPill tone={s.tone}>{s.th}</StatusPill>;
    },
  },
];

const buildFilters = (
  categories: CategoryDef[],
  variantNames: string[],
): DataTableFilter<StockRow>[] => [
  {
    id: "category",
    label: "หมวดสินค้า",
    type: "multi",
    accessor: (r) => r.category,
    options: categories.map((c) => ({ value: c.id, label: c.th })),
  },
  {
    id: "variant",
    label: "ตัวเลือก",
    type: "multi",
    accessor: (r) => r.variantName,
    options: variantNames.map((name) => ({ value: name, label: name })),
  },
  {
    id: "status",
    label: "สถานะสต๊อก",
    accessor: (r) => stockStatus(r.stock).th,
    options: [
      { value: "ปกติ", label: "ปกติ" },
      { value: "ใกล้หมด", label: "ใกล้หมด" },
      { value: "หมดสต๊อก", label: "หมดสต๊อก" },
    ],
  },
];

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function AdminStock() {
  // Balances are DERIVED from the movement ledger server-side — this page never
  // writes a stock number directly, it only appends movements.
  const [rows, setRows] = React.useState<StockRow[]>([]);
  const [categories, setCategories] = React.useState<CategoryDef[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");

  React.useEffect(() => {
    void Promise.all([
      fetch("/api/admin/stock").then(async (res) => {
        if (!res.ok) throw new Error("โหลดรายการ Inventory ไม่สำเร็จ");
        return res.json() as Promise<StockRow[]>;
      }),
      fetch("/api/admin/categories").then(async (res) => {
        if (!res.ok) throw new Error("โหลดหมวดสินค้าไม่สำเร็จ");
        return res.json() as Promise<CategoryDef[]>;
      }),
    ])
      .then(([data, cats]) => {
        setRows(data);
        setCategories(cats);
      })
      .catch((error: unknown) => {
        setLoadError(
          error instanceof Error ? error.message : "โหลดข้อมูลไม่สำเร็จ",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const catLabel = React.useCallback(
    (id: string) => categories.find((c) => c.id === id)?.th ?? id,
    [categories],
  );
  const columns = React.useMemo(() => buildColumns(catLabel), [catLabel]);
  const variantNames = React.useMemo(
    () => [...new Set(rows.map((r) => r.variantName))],
    [rows],
  );
  const filters = React.useMemo(
    () => buildFilters(categories, variantNames),
    [categories, variantNames],
  );

  // movement dialog — one SKU (with its ledger) or the whole selection
  const [targets, setTargets] = React.useState<StockRow[] | null>(null);
  const [history, setHistory] = React.useState<StockMovement[] | null>(null);
  const [type, setType] = React.useState<MovementType>("in");
  const [qty, setQty] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState("");
  const [pendingDelete, setPendingDelete] = React.useState<StockRow[] | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openMovement = (t: StockRow[], clear?: () => void) => {
    clearSelectionRef.current = clear ?? null;
    setType("in");
    setQty("");
    setNote("");
    setSaveError("");
    setTargets(t);
    setHistory(null);
    if (t.length === 1) {
      void fetch(`/api/admin/stock/movements?key=${encodeURIComponent(t[0].key)}`)
        .then((res) => res.json())
        .then(setHistory);
    }
  };

  const saveMovement = async () => {
    if (!targets) return;
    const quantity = Number(qty);
    if (
      !Number.isInteger(quantity) ||
      (type === "count" ? quantity < 0 : quantity <= 0)
    ) {
      setSaveError(
        type === "count"
          ? "กรอกยอดนับจริงเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป"
          : "กรอกจำนวนเต็มที่มากกว่า 0",
      );
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/admin/stock/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keys: targets.map((t) => t.key),
          type,
          qty: quantity,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error === "invalid movement"
            ? "ข้อมูลการเคลื่อนไหวไม่ถูกต้อง"
            : data?.error || "บันทึกสต๊อกไม่สำเร็จ",
        );
      }
      setRows(data as StockRow[]);
      clearSelectionRef.current?.();
      setTargets(null);
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "บันทึกสต๊อกไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete?.length) return;
    setDeleting(true);
    setLoadError("");
    try {
      const res = await fetch("/api/admin/stock", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys: pendingDelete.map((r) => r.key) }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? "ลบรายการไม่สำเร็จ");
      }
      setRows(data as StockRow[]);
      clearSelectionRef.current?.();
      setPendingDelete(null);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "ลบรายการไม่สำเร็จ",
      );
    } finally {
      setDeleting(false);
    }
  };

  const lowCount = rows.filter((r) => r.stock <= LOW_STOCK).length;
  const single = targets?.length === 1 ? targets[0] : null;
  const deleteBlocked = pendingDelete?.some((r) => r.stock > 0)
    ? "ตัวเลือกที่จะลบยังมีสต๊อก กรุณาปรับสต๊อกเป็น 0 ก่อน"
    : null;

  return (
    <>
      <PageHead
        title="รายการสินค้า"
        action={
          lowCount > 0 ? (
            <p className="text-sm text-stone">
              ใกล้หมด/หมดสต๊อก{" "}
              <span className="font-semibold text-rust">{lowCount}</span> รายการ
            </p>
          ) : undefined
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        getRowKey={(r) => r.key}
        sortable
        searchable
        searchPlaceholder="ค้นหาสินค้าในสต๊อก"
        filters={filters}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={10}
        mobileInfiniteScroll
        selectable
        dense
        loading={loading}
        onRowClick={(r) => openMovement([r])}
        rowActions={{
          onEdit: (r) => openMovement([r]),
          editLabel: "ดู log / บันทึกเคลื่อนไหว",
          onDelete: (r) => {
            clearSelectionRef.current = null;
            setPendingDelete([r]);
          },
        }}
        emptyState={
          <EmptyState
            icon={Boxes}
            title="ไม่พบรายการสต๊อก"
            description="ยังไม่มีรายการที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
          />
        }
        bulkBar={(selected, clear) => (
          <BulkActionBar count={selected.length} onClear={clear}>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openMovement(selected, clear)}
            >
              <ClipboardList className="size-4" aria-hidden />
              บันทึกเคลื่อนไหวที่เลือก
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                clearSelectionRef.current = clear;
                setPendingDelete(selected);
              }}
            >
              <Trash2 className="size-4" aria-hidden />
              ลบที่เลือก
            </Button>
          </BulkActionBar>
        )}
      />
      {loadError && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {loadError}
        </p>
      )}

      <FormDialog
        open={targets != null}
        onOpenChange={(open) => {
          if (!open) setTargets(null);
        }}
        title={
          single
            ? `${single.productName} · ${single.variantName}`
            : "บันทึกเคลื่อนไหวสต๊อก"
        }
        description={
          single
            ? `คงเหลือปัจจุบัน ${single.stock} — ยอดคำนวณจาก log ไม่แก้ตัวเลขตรงๆ`
            : `บันทึกรายการเดียวกันให้ ${targets?.length ?? 0} SKU ที่เลือก`
        }
        onSave={saveMovement}
        saving={saving}
        saveLabel="บันทึกรายการ"
        scrollable={Boolean(single)}
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>ประเภทรายการ</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as MovementType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(MOVEMENT_TYPE) as MovementType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {MOVEMENT_TYPE[t].th}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-stone">{MOVEMENT_TYPE[type].hint}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mv-qty">
                {type === "count" ? "จำนวนที่นับได้จริง" : "จำนวน"}
              </Label>
              <Input
                id="mv-qty"
                type="number"
                min={0}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="0"
                autoFocus
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mv-note">หมายเหตุ</Label>
            <Input
              id="mv-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="เช่น รับล็อตผลิต #L-0718 / ถุงชำรุด"
            />
          </div>
          {saveError && (
            <p role="alert" className="text-sm text-destructive">
              {saveError}
            </p>
          )}

          {single && (
            <div className="space-y-1.5">
              <Label>ประวัติเคลื่อนไหวล่าสุด</Label>
              {history == null ? (
                <p className="px-1 py-2 text-xs text-stone">กำลังโหลด…</p>
              ) : history.length === 0 ? (
                <p className="px-1 py-2 text-xs text-stone">
                  ยังไม่มีรายการ — ยอดปัจจุบันคือยอดตั้งต้น
                </p>
              ) : (
                <div className="overflow-hidden rounded-md border border-carbon/10">
                  {history.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-3 border-b border-carbon/[0.07] bg-bone px-3 py-2 text-sm last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-carbon">
                          <StatusPill tone={MOVEMENT_TYPE[m.type].tone}>
                            {MOVEMENT_TYPE[m.type].th}
                          </StatusPill>
                          <span className="truncate text-xs text-stone">
                            {m.note}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-stone">
                          {fmtWhen(m.at)} · {m.by}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                          m.qty < 0 ? "text-rust" : "text-carbon"
                        }`}
                      >
                        {m.qty > 0 ? `+${m.qty}` : m.qty}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="ลบรายการสินค้า?"
        description="รายการจะถูกลบออกจากระบบ — ประวัติสต๊อกและคำสั่งซื้อเดิมยังคงอยู่"
        itemType="รายการสินค้า"
        itemName={
          pendingDelete?.length === 1
            ? `${pendingDelete[0].productName} · ${pendingDelete[0].variantName}`
            : `${pendingDelete?.length ?? 0} รายการ`
        }
        disabledReason={deleteBlocked || null}
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </>
  );
}
