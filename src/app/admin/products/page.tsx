"use client";

import * as React from "react";
import Link from "next/link";
import { Package, Plus, Trash2 } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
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
import { PRODUCTS, CATEGORIES, type Category, type Product } from "../../products-data";
import { thb } from "../_data";

const catLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.th ?? id;

const LIFE_STAGE_TH: Record<Product["lifeStage"], string> = {
  puppy: "ลูกสุนัข",
  adult: "โตเต็มวัย",
  senior: "สูงวัย",
  all: "ทุกช่วงวัย",
};

const BADGE_TH: Record<string, string> = {
  bestseller: "ขายดี",
  new: "มาใหม่",
  "vet-formulated": "สูตรสัตวแพทย์",
};

const badgeTone: Record<string, string> = {
  bestseller: "warning",
  new: "info",
  "vet-formulated": "success",
};

const totalStock = (p: Product) => p.bagSizes.reduce((s, b) => s + b.stock, 0);

/** Editable subset of Product driven by the create/edit dialog. */
type ProductForm = {
  name: string;
  nameEn: string;
  category: Category;
  lifeStage: Product["lifeStage"];
  pricePerKg: string;
  badge: string; // "" = ไม่มีป้าย
};

const EMPTY_FORM: ProductForm = {
  name: "",
  nameEn: "",
  category: "kibble",
  lifeStage: "adult",
  pricePerKg: "",
  badge: "",
};

const COLUMNS: ColumnDef<Product>[] = [
  {
    id: "name",
    header: "สินค้า",
    accessor: (p) => `${p.name} ${p.nameEn}`,
    sortable: true,
    hideable: false,
    width: "16rem",
    cell: (p) => (
      <div className="flex items-center gap-3">
        <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-md border border-carbon/10 bg-bone">
          {p.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.image} alt="" className="size-full object-cover" />
          ) : (
            <Package className="size-4 text-stone" aria-hidden />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-carbon">{p.name}</p>
          <p className="truncate text-xs text-stone">{p.nameEn}</p>
        </div>
      </div>
    ),
  },
  {
    id: "category",
    header: "หมวด",
    accessor: (p) => catLabel(p.category),
    sortable: true,
    cell: (p) => <span className="text-stone">{catLabel(p.category)}</span>,
  },
  {
    id: "lifeStage",
    header: "ช่วงวัย",
    accessor: (p) => LIFE_STAGE_TH[p.lifeStage],
    sortable: true,
    cell: (p) => <span className="text-stone">{LIFE_STAGE_TH[p.lifeStage]}</span>,
  },
  {
    id: "pricePerKg",
    header: "ราคา/กก.",
    accessor: (p) => p.pricePerKg,
    sortable: true,
    align: "right",
    cell: (p) => <>฿{thb(p.pricePerKg)}</>,
  },
  {
    id: "stock",
    header: "สต๊อกรวม",
    accessor: totalStock,
    sortable: true,
    align: "right",
    cell: (p) => {
      const stock = totalStock(p);
      return (
        <Link
          href="/admin/stock"
          onClick={(e) => e.stopPropagation()}
          className={
            stock <= 120
              ? "font-medium text-rust underline-offset-4 hover:underline"
              : "underline-offset-4 hover:underline"
          }
          title="ดูสต๊อกรายถุงในหน้าสต๊อก"
        >
          {stock}
        </Link>
      );
    },
  },
  {
    id: "badge",
    header: "สถานะ",
    accessor: (p) => (p.badge ? BADGE_TH[p.badge] ?? p.badge : "ปกติ"),
    cell: (p) =>
      p.badge ? (
        <StatusPill tone={badgeTone[p.badge] ?? "muted"}>
          {BADGE_TH[p.badge] ?? p.badge}
        </StatusPill>
      ) : (
        <StatusPill tone="muted">ปกติ</StatusPill>
      ),
  },
];

const FILTERS: DataTableFilter<Product>[] = [
  {
    id: "category",
    label: "หมวดสินค้า",
    type: "multi",
    accessor: (p) => p.category,
    options: CATEGORIES.map((c) => ({ value: c.id, label: c.th })),
  },
  {
    id: "lifeStage",
    label: "ช่วงวัย",
    accessor: (p) => p.lifeStage,
    options: (Object.keys(LIFE_STAGE_TH) as Product["lifeStage"][]).map(
      (id) => ({ value: id, label: LIFE_STAGE_TH[id] }),
    ),
  },
];

export default function AdminProducts() {
  // Mock catalogue held in state so create/edit/delete demo the real flow.
  const [rows, setRows] = React.useState<Product[]>(PRODUCTS);

  // create/edit dialog
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [form, setForm] = React.useState<ProductForm>(EMPTY_FORM);
  const set = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // delete confirmation (single row or bulk selection)
  const [pendingDelete, setPendingDelete] = React.useState<Product[] | null>(null);
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      nameEn: p.nameEn,
      category: p.category,
      lifeStage: p.lifeStage,
      pricePerKg: String(p.pricePerKg),
      badge: p.badge ?? "",
    });
    setDialogOpen(true);
  };

  const save = () => {
    const pricePerKg = Number(form.pricePerKg) || 0;
    const badge = (form.badge || null) as Product["badge"];
    if (editing) {
      setRows((prev) =>
        prev.map((p) =>
          p.id === editing.id
            ? {
                ...p,
                name: form.name.trim() || p.name,
                nameEn: form.nameEn.trim() || p.nameEn,
                category: form.category,
                lifeStage: form.lifeStage,
                pricePerKg,
                badge,
              }
            : p,
        ),
      );
    } else {
      const id = `p-${Date.now()}`;
      setRows((prev) => [
        {
          id,
          slug: id,
          name: form.name.trim() || "สินค้าใหม่",
          nameEn: form.nameEn.trim() || "New product",
          brand: "PETTO",
          category: form.category,
          lifeStage: form.lifeStage,
          protein: "",
          pricePerKg,
          bagSizes: [
            { size: "1kg", kg: 1, price: pricePerKg, stock: 0 },
            { size: "3kg", kg: 3, price: pricePerKg * 3, stock: 0 },
            { size: "8kg", kg: 8, price: pricePerKg * 8, stock: 0 },
          ],
          rating: 0,
          ratingCount: 0,
          image: "",
          ingredients: [],
          guaranteedAnalysis: [],
          description: "",
          badge,
        },
        ...prev,
      ]);
    }
    setDialogOpen(false);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const ids = new Set(pendingDelete.map((p) => p.id));
    setRows((prev) => prev.filter((p) => !ids.has(p.id)));
    clearSelectionRef.current?.();
    setPendingDelete(null);
  };

  return (
    <>
      <PageHead eyebrow="Catalogue" title="สินค้า" />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(p) => p.id}
        sortable
        searchable
        searchPlaceholder="ค้นหาสินค้า"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        rowActions={{
          onEdit: openEdit,
          onDelete: (p) => {
            clearSelectionRef.current = null;
            setPendingDelete([p]);
          },
        }}
        toolbar={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="size-4" aria-hidden /> เพิ่มสินค้า
          </Button>
        }
        emptyState={
          <EmptyState
            icon={Package}
            title="ไม่พบสินค้า"
            description="ยังไม่มีสินค้าที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
          />
        }
        bulkBar={(selected, clear) => (
          <BulkActionBar count={selected.length} onClear={clear}>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                clearSelectionRef.current = clear;
                setPendingDelete(selected);
              }}
            >
              <Trash2 className="size-4" aria-hidden /> ลบที่เลือก
            </Button>
          </BulkActionBar>
        )}
      />

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}
        description={
          editing
            ? `แก้ไขรายละเอียดของ "${editing.name}"`
            : "กรอกรายละเอียดสินค้าใหม่ สต๊อกเริ่มต้นที่ 0 — ไปเติมได้ที่หน้าสต๊อก"
        }
        onSave={save}
        saveLabel={editing ? "บันทึก" : "เพิ่มสินค้า"}
        saveIcon={editing ? undefined : <Plus className="size-4" aria-hidden />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="p-name">ชื่อสินค้า (ไทย)</Label>
            <Input
              id="p-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="เช่น เม็ดแกะไฮแลนด์"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="p-name-en">ชื่อสินค้า (EN)</Label>
            <Input
              id="p-name-en"
              value={form.nameEn}
              onChange={(e) => set("nameEn", e.target.value)}
              placeholder="e.g. Highland Lamb Kibble"
            />
          </div>
          <div className="space-y-1.5">
            <Label>หมวด</Label>
            <Select
              value={form.category}
              onValueChange={(v) => set("category", v as Category)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.th}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>ช่วงวัย</Label>
            <Select
              value={form.lifeStage}
              onValueChange={(v) => set("lifeStage", v as Product["lifeStage"])}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LIFE_STAGE_TH) as Product["lifeStage"][]).map(
                  (id) => (
                    <SelectItem key={id} value={id}>
                      {LIFE_STAGE_TH[id]}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-price">ราคา/กก. (บาท)</Label>
            <Input
              id="p-price"
              type="number"
              min={0}
              value={form.pricePerKg}
              onChange={(e) => set("pricePerKg", e.target.value)}
              placeholder="0"
            />
          </div>
          <div className="space-y-1.5">
            <Label>ป้ายสถานะ</Label>
            <Select
              value={form.badge || "none"}
              onValueChange={(v) => set("badge", v === "none" ? "" : v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">ปกติ (ไม่มีป้าย)</SelectItem>
                {Object.entries(BADGE_TH).map(([id, th]) => (
                  <SelectItem key={id} value={id}>
                    {th}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        itemType="สินค้า"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].name
            : `${pendingDelete?.length ?? 0} รายการ`
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
