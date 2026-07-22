"use client";

import * as React from "react";
import { Boxes, Package, PencilRuler } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DataTable,
  type ColumnDef,
  type DataTableFilter,
} from "@/components/ui/data-table";
import {
  PRODUCTS,
  CATEGORIES,
  type BagSize,
  type Category,
} from "../../products-data";
import { thb } from "../_data";

const catLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.th ?? id;

/** One row per product × bag size — the SKU-level view the products table only sums up. */
type StockRow = {
  key: string;
  productName: string;
  productNameEn: string;
  image: string;
  category: Category;
  size: BagSize;
  price: number;
  stock: number;
};

const INITIAL_ROWS: StockRow[] = PRODUCTS.flatMap((p) =>
  p.bagSizes.map((b) => ({
    key: `${p.id}__${b.size}`,
    productName: p.name,
    productNameEn: p.nameEn,
    image: p.image,
    category: p.category,
    size: b.size,
    price: b.price,
    stock: b.stock,
  })),
);

/** ใกล้หมด threshold — same cut-off the dashboard's low-stock list uses. */
const LOW_STOCK = 40;

function stockStatus(stock: number): { th: string; tone: string } {
  if (stock <= 0) return { th: "หมดสต๊อก", tone: "warning" };
  if (stock <= LOW_STOCK) return { th: "ใกล้หมด", tone: "warning" };
  return { th: "ปกติ", tone: "success" };
}

const COLUMNS: ColumnDef<StockRow>[] = [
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
    id: "size",
    header: "ขนาดถุง",
    accessor: (r) => r.size,
    sortable: true,
    cell: (r) => <span className="font-mono text-xs text-carbon">{r.size}</span>,
  },
  {
    id: "category",
    header: "หมวด",
    accessor: (r) => catLabel(r.category),
    sortable: true,
    cell: (r) => <span className="text-stone">{catLabel(r.category)}</span>,
  },
  {
    id: "price",
    header: "ราคาถุง",
    accessor: (r) => r.price,
    sortable: true,
    align: "right",
    cell: (r) => <>฿{thb(r.price)}</>,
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
    id: "status",
    header: "สถานะ",
    accessor: (r) => stockStatus(r.stock).th,
    cell: (r) => {
      const s = stockStatus(r.stock);
      return <StatusPill tone={s.tone}>{s.th}</StatusPill>;
    },
  },
];

const FILTERS: DataTableFilter<StockRow>[] = [
  {
    id: "category",
    label: "หมวดสินค้า",
    type: "multi",
    accessor: (r) => r.category,
    options: CATEGORIES.map((c) => ({ value: c.id, label: c.th })),
  },
  {
    id: "size",
    label: "ขนาดถุง",
    type: "multi",
    accessor: (r) => r.size,
    options: (["1kg", "3kg", "8kg"] as BagSize[]).map((s) => ({
      value: s,
      label: s,
    })),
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

export default function AdminStock() {
  // Mock inventory held in state so the adjust dialog demos the real flow.
  const [rows, setRows] = React.useState<StockRow[]>(INITIAL_ROWS);

  // adjust dialog — targets one row (pencil) or the whole selection (bulk bar)
  const [targets, setTargets] = React.useState<StockRow[] | null>(null);
  const [stockValue, setStockValue] = React.useState("");
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openAdjust = (t: StockRow[], clear?: () => void) => {
    clearSelectionRef.current = clear ?? null;
    setStockValue(t.length === 1 ? String(t[0].stock) : "");
    setTargets(t);
  };

  const saveAdjust = () => {
    if (!targets) return;
    const value = Math.max(0, Number(stockValue) || 0);
    const keys = new Set(targets.map((t) => t.key));
    setRows((prev) =>
      prev.map((r) => (keys.has(r.key) ? { ...r, stock: value } : r)),
    );
    clearSelectionRef.current?.();
    setTargets(null);
  };

  const lowCount = rows.filter((r) => r.stock <= LOW_STOCK).length;

  return (
    <>
      <PageHead
        eyebrow="Inventory"
        title="สต๊อก"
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
        columns={COLUMNS}
        data={rows}
        getRowKey={(r) => r.key}
        sortable
        searchable
        searchPlaceholder="ค้นหาสินค้าในสต๊อก"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={10}
        mobileInfiniteScroll
        selectable
        dense
        rowActions={{
          onEdit: (r) => openAdjust([r]),
          editLabel: "ปรับสต๊อก",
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
              onClick={() => openAdjust(selected, clear)}
            >
              <PencilRuler className="size-4" aria-hidden /> ปรับสต๊อกที่เลือก
            </Button>
          </BulkActionBar>
        )}
      />

      <FormDialog
        open={targets != null}
        onOpenChange={(open) => {
          if (!open) setTargets(null);
        }}
        title="ปรับสต๊อก"
        description={
          targets?.length === 1
            ? `${targets[0].productName} · ถุง ${targets[0].size} (คงเหลือ ${targets[0].stock})`
            : `ตั้งจำนวนคงเหลือใหม่ให้ ${targets?.length ?? 0} รายการที่เลือก`
        }
        onSave={saveAdjust}
        saveLabel="บันทึกสต๊อก"
      >
        <div className="space-y-1.5">
          <Label htmlFor="stock-value">จำนวนคงเหลือใหม่</Label>
          <Input
            id="stock-value"
            type="number"
            min={0}
            value={stockValue}
            onChange={(e) => setStockValue(e.target.value)}
            placeholder="0"
            autoFocus
          />
        </div>
      </FormDialog>
    </>
  );
}
