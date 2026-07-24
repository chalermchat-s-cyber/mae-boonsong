"use client";

import * as React from "react";
import {
  Images,
  Package,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { MediaPickerDialog } from "@/components/admin/MediaPickerDialog";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/ui/empty-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { useViewMode } from "@/components/ui/view-toggle";
import { cn } from "@/lib/utils";
import type {
  CategoryDef,
  LifeStageDef,
  Product,
} from "../../products-data";
import { thb } from "../_data";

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

const totalStock = (p: Product) => p.variants.reduce((s, v) => s + v.stock, 0);

const priceRange = (p: Product): string => {
  const prices = p.variants.map((v) => v.price);
  if (prices.length === 0) return "—";
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? `฿${thb(min)}` : `฿${thb(min)}–${thb(max)}`;
};

/** แถว variant ในฟอร์ม — id มีเฉพาะตัวที่มาจากของเดิม (คงสต๊อกไว้ฝั่ง API) */
type VariantForm = {
  id?: string;
  name: string;
  detail: string;
  price: string;
  stock: string; // ยอดตั้งต้น — มีผลเฉพาะตัวใหม่/ตอนสร้างสินค้า
};

const EMPTY_VARIANT: VariantForm = { name: "", detail: "", price: "", stock: "0" };

type ProductForm = {
  name: string;
  nameEn: string;
  /** พิมพ์อิสระแบบ hashtag — ไม่ตรงกับหมวดที่มี = สร้างหมวดใหม่ให้ตอนบันทึก */
  categoryText: string;
  lifeStage: string;
  pricePerKg: string;
  badge: string; // "" = ไม่มีป้าย
  image: string;
  protein: string;
  description: string;
  /** บรรทัดละ 1 รายการ */
  ingredients: string;
  variants: VariantForm[];
  sizeChoice: boolean;
  subscriptionChoice: boolean;
};

const EMPTY_FORM: ProductForm = {
  name: "",
  nameEn: "",
  categoryText: "",
  lifeStage: "adult",
  pricePerKg: "",
  badge: "",
  image: "",
  protein: "",
  description: "",
  ingredients: "",
  variants: [{ ...EMPTY_VARIANT }],
  sizeChoice: true,
  subscriptionChoice: true,
};

export default function AdminProducts() {
  // Catalogue + taxonomy live behind the API; every mutation goes through it.
  const [rows, setRows] = React.useState<Product[]>([]);
  const [categories, setCategories] = React.useState<CategoryDef[]>([]);
  const [lifeStages, setLifeStages] = React.useState<LifeStageDef[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [apiError, setApiError] = React.useState<string | null>(null);
  const [view, setView] = useViewMode("admin-products", "table");

  const refresh = React.useCallback(() => {
    void Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/categories"),
      fetch("/api/admin/life-stages"),
    ])
      .then(async (responses) => {
        const bodies = await Promise.all(responses.map((res) => res.json()));
        const failed = responses.findIndex((res) => !res.ok);
        if (failed >= 0) {
          throw new Error(bodies[failed]?.error ?? "โหลดข้อมูลไม่สำเร็จ");
        }
        return bodies;
      })
      .then(([products, cats, stages]) => {
        setRows(products);
        setCategories(cats);
        setLifeStages(stages);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        setApiError(
          reason instanceof Error ? reason.message : "โหลดข้อมูลไม่สำเร็จ",
        );
        setLoading(false);
      });
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const catLabel = React.useCallback(
    (id: string) => categories.find((c) => c.id === id)?.th ?? id,
    [categories],
  );
  const stageLabel = React.useCallback(
    (id: string) => lifeStages.find((l) => l.id === id)?.th ?? id,
    [lifeStages],
  );

  const columns = React.useMemo<ColumnDef<Product>[]>(
    () => [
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
        accessor: (p) => stageLabel(p.lifeStage),
        sortable: true,
        cell: (p) => (
          <span className="text-stone">{stageLabel(p.lifeStage)}</span>
        ),
      },
      {
        id: "variants",
        header: "ตัวเลือก",
        accessor: (p) => p.variants.length,
        align: "center",
        cell: (p) => (
          <span className="tabular-nums text-stone">
            {p.variants.length} ตัวเลือก
          </span>
        ),
      },
      {
        id: "price",
        header: "ราคา",
        accessor: (p) => Math.min(...p.variants.map((v) => v.price)),
        sortable: true,
        align: "right",
        cell: (p) => <span className="tabular-nums">{priceRange(p)}</span>,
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
            <span
              className={stock <= 120 ? "font-medium text-rust" : undefined}
            >
              {stock}
            </span>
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
    ],
    [catLabel, stageLabel],
  );

  const filters = React.useMemo<DataTableFilter<Product>[]>(
    () => [
      {
        id: "category",
        label: "หมวดสินค้า",
        type: "multi",
        accessor: (p) => p.category,
        options: categories.map((c) => ({ value: c.id, label: c.th })),
      },
      {
        id: "lifeStage",
        label: "ช่วงวัย",
        accessor: (p) => p.lifeStage,
        options: lifeStages.map((l) => ({ value: l.id, label: l.th })),
      },
    ],
    [categories, lifeStages],
  );

  // create/edit dialog
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [form, setForm] = React.useState<ProductForm>(EMPTY_FORM);
  const set = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const setVariant = (index: number, patch: Partial<VariantForm>) =>
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }));

  // product image — upload ใหม่ หรือเลือกจาก media center
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const imageInputRef = React.useRef<HTMLInputElement>(null);

  const uploadImage = async (file: File | undefined) => {
    if (!file) return;
    setApiError(null);
    setUploadingImage(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    if (res.ok) {
      const item = await res.json();
      set("image", item.url);
    } else {
      const body = await res.json().catch(() => null);
      setApiError(body?.error ?? "อัปโหลดรูปไม่สำเร็จ");
    }
    setUploadingImage(false);
  };

  // delete confirmation (single row or bulk selection)
  const [pendingDelete, setPendingDelete] = React.useState<Product[] | null>(
    null,
  );
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setApiError(null);
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryText: categories[0]?.th ?? "",
      lifeStage: lifeStages[0]?.id ?? "adult",
      variants: [{ ...EMPTY_VARIANT }],
    });
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setApiError(null);
    setEditing(p);
    setForm({
      name: p.name,
      nameEn: p.nameEn,
      categoryText: catLabel(p.category),
      lifeStage: p.lifeStage,
      pricePerKg: String(p.pricePerKg || ""),
      badge: p.badge ?? "",
      image: p.image,
      protein: p.protein,
      description: p.description,
      ingredients: p.ingredients.join("\n"),
      variants: p.variants.map((v) => ({
        id: v.id,
        name: v.name,
        detail: v.detail ?? "",
        price: String(v.price),
        stock: String(v.stock),
      })),
      sizeChoice: p.storefrontOptions?.sizeChoice ?? true,
      subscriptionChoice: p.storefrontOptions?.subscriptionChoice ?? true,
    });
    setDialogOpen(true);
  };

  /** หมวดแบบ hashtag: match กับของเดิม (ไทย/EN, ไม่สนตัวพิมพ์) — ไม่เจอ = สร้างใหม่ */
  const resolveCategory = async (text: string): Promise<string> => {
    const q = text.trim().toLowerCase();
    const found = categories.find(
      (c) => c.th.toLowerCase() === q || c.label.toLowerCase() === q,
    );
    if (found) return found.id;
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ th: text.trim(), label: text.trim() }),
    });
    const created = await res.json();
    if (!res.ok) throw new Error(created?.error ?? "สร้างหมวดหมู่ไม่สำเร็จ");
    return created.id;
  };

  const save = async () => {
    setApiError(null);
    try {
      const category = await resolveCategory(
        form.categoryText || categories[0]?.th || "อื่นๆ",
      );
      const payload = {
        name: form.name,
        nameEn: form.nameEn,
        category,
        lifeStage: form.lifeStage,
        pricePerKg: Number(form.pricePerKg) || 0,
        badge: form.badge || null,
        image: form.image,
        protein: form.protein,
        description: form.description,
        ingredients: form.ingredients,
        variants: form.variants
          .filter((v) => v.name.trim())
          .map((v) => ({
            id: v.id,
            name: v.name,
            detail: v.detail,
            price: Number(v.price) || 0,
            stock: Number(v.stock) || 0,
          })),
        storefrontOptions: {
          sizeChoice: form.sizeChoice,
          subscriptionChoice: form.subscriptionChoice,
        },
      };
      const response = await fetch(
        editing ? `/api/admin/products/${editing.id}` : "/api/admin/products",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error ?? "บันทึกสินค้าไม่สำเร็จ");
      setDialogOpen(false);
      refresh();
    } catch (reason) {
      setApiError(
        reason instanceof Error ? reason.message : "บันทึกสินค้าไม่สำเร็จ",
      );
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setApiError(null);
    const response = await fetch("/api/admin/products", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: pendingDelete.map((p) => p.id) }),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      setApiError(body?.error ?? "ลบสินค้าไม่สำเร็จ");
      return;
    }
    clearSelectionRef.current?.();
    setPendingDelete(null);
    refresh();
  };

  return (
    <>
      <PageHead eyebrow="Catalogue" title="สินค้า" />
      {apiError && (
        <p className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {apiError}
        </p>
      )}

      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void uploadImage(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <DataTable
        columns={columns}
        data={rows}
        getRowKey={(p) => p.id}
        sortable
        searchable
        searchPlaceholder="ค้นหาสินค้า"
        filters={filters}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        loading={loading}
        view={view}
        onViewChange={setView}
        cardGridClassName="grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        cardRender={(p, ctx) => {
          const stock = totalStock(p);
          return (
            // div ไม่ใช่ button — ข้างในมี Checkbox/ปุ่มแก้ไขซ้อนอยู่
            <div
              onClick={ctx.toggleSelected}
              className={cn(
                "group relative cursor-pointer overflow-hidden rounded-lg border bg-card text-left shadow-soft transition-all",
                ctx.selected
                  ? "border-rust ring-2 ring-rust/30"
                  : "border-border/70 hover:border-carbon/25",
              )}
            >
              <span
                className={cn(
                  "absolute left-2 top-2 z-10 transition-opacity",
                  ctx.selected
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100",
                )}
              >
                <Checkbox
                  checked={ctx.selected}
                  onCheckedChange={ctx.toggleSelected}
                  aria-label="เลือกสินค้านี้"
                />
              </span>
              <button
                type="button"
                title="แก้ไขสินค้า"
                aria-label="แก้ไขสินค้า"
                onClick={(e) => {
                  e.stopPropagation();
                  openEdit(p);
                }}
                className="absolute right-2 top-2 z-10 grid size-7 place-items-center rounded-md border border-carbon/10 bg-paper/90 text-stone opacity-0 transition-opacity hover:text-rust group-hover:opacity-100"
              >
                <Pencil className="size-3.5" aria-hidden />
              </button>
              <span className="block aspect-square w-full bg-bone">
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.image}
                    alt={p.name}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="grid size-full place-items-center">
                    <Package className="size-6 text-stone" aria-hidden />
                  </span>
                )}
              </span>
              <span className="block border-t border-border/60 px-2.5 py-2">
                <span className="block truncate text-xs font-medium text-carbon">
                  {p.name}
                </span>
                <span className="block truncate text-[11px] text-stone">
                  {p.nameEn}
                </span>
                <span className="mt-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold tabular-nums text-carbon">
                    {priceRange(p)}
                  </span>
                  <span
                    className={cn(
                      "tabular-nums",
                      stock <= 120 ? "font-medium text-rust" : "text-stone",
                    )}
                  >
                    สต๊อก {stock}
                  </span>
                </span>
              </span>
            </div>
          );
        }}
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
            : "กรอกรายละเอียดสินค้าใหม่ให้ครบ — สินค้าจะขึ้นหน้าร้านทันที"
        }
        onSave={save}
        saveLabel={editing ? "บันทึก" : "เพิ่มสินค้า"}
        saveIcon={editing ? undefined : <Plus className="size-4" aria-hidden />}
        scrollable
        className="sm:max-w-2xl"
      >
        <div className="space-y-4">
          {/* ── รูปสินค้า ── */}
          <div className="space-y-1.5">
            <Label>รูปสินค้า</Label>
            <div className="flex items-center gap-3">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-md border border-carbon/10 bg-bone">
                {form.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={form.image}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Package className="size-5 text-stone" aria-hidden />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                >
                  <Upload className="size-4" aria-hidden />
                  {uploadingImage ? "กำลังอัปโหลด…" : "อัปโหลดรูป"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPickerOpen(true)}
                >
                  <Images className="size-4" aria-hidden /> เลือกจากมีเดีย
                </Button>
                {form.image && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-stone hover:text-destructive"
                    onClick={() => set("image", "")}
                  >
                    เอารูปออก
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* ── ชื่อ + หมวด + ช่วงวัย ── */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">ชื่อสินค้า (ไทย)</Label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="เช่น เม็ดแกะไฮแลนด์"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-name-en">ชื่อสินค้า (EN)</Label>
              <Input
                id="p-name-en"
                value={form.nameEn}
                onChange={(e) => set("nameEn", e.target.value)}
                placeholder="e.g. Highland Lamb Kibble"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-category">หมวด</Label>
              <Input
                id="p-category"
                list="category-suggestions"
                value={form.categoryText}
                onChange={(e) => set("categoryText", e.target.value)}
                placeholder="พิมพ์หมวด — ไม่มีจะสร้างใหม่ให้"
              />
              <datalist id="category-suggestions">
                {categories.map((c) => (
                  <option key={c.id} value={c.th}>
                    {c.label}
                  </option>
                ))}
              </datalist>
              <p className="text-xs text-stone">
                เหมือน hashtag — พิมพ์หมวดใหม่ได้เลย ระบบสร้างให้ตอนบันทึก ·
                จัดการที่หน้า หมวดหมู่
              </p>
            </div>
            <div className="space-y-1.5">
              <Label>ช่วงวัย</Label>
              <Select
                value={form.lifeStage}
                onValueChange={(v) => set("lifeStage", v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {lifeStages.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.th}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-protein">โปรตีน/จุดขายหลัก</Label>
              <Input
                id="p-protein"
                value={form.protein}
                onChange={(e) => set("protein", e.target.value)}
                placeholder='เช่น "Lamb · barley"'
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

          {/* ── คำอธิบาย + ส่วนผสม ── */}
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">คำอธิบายสินค้า</Label>
            <Textarea
              id="p-desc"
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="เล่าเรื่องสินค้า สูตร จุดเด่น สำหรับหน้าร้าน"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-ingredients">ส่วนผสม (บรรทัดละ 1 รายการ)</Label>
            <Textarea
              id="p-ingredients"
              rows={4}
              value={form.ingredients}
              onChange={(e) => set("ingredients", e.target.value)}
              placeholder={"เนื้อแกะ 42%\nข้าวบาร์เลย์\nฟักทอง"}
            />
          </div>

          {/* ── item variants — หัวใจของราคา ── */}
          <div className="space-y-2">
            <Label>ตัวเลือกสินค้า (variants)</Label>
            <p className="text-xs text-stone">
              จะเป็นขนาดถุง ไซซ์ แพ็ค หรือรสชาติก็ได้ — ราคา/สต๊อกแยกต่อตัวเลือก
              {editing && " · สต๊อกของตัวเดิมแก้ผ่านหน้า สต๊อก เท่านั้น"}
            </p>
            {form.variants.map((v, i) => (
              <div
                key={v.id ?? `new-${i}`}
                className="grid grid-cols-[1fr_1fr_5.5rem_5rem_2rem] items-center gap-2 rounded-md border border-carbon/10 bg-bone p-2"
              >
                <Input
                  aria-label="ชื่อตัวเลือก"
                  value={v.name}
                  placeholder="เช่น 3kg / ไซซ์ M"
                  onChange={(e) => setVariant(i, { name: e.target.value })}
                />
                <Input
                  aria-label="รายละเอียด"
                  value={v.detail}
                  placeholder="เช่น 3 กก. / 12 ชิ้น"
                  onChange={(e) => setVariant(i, { detail: e.target.value })}
                />
                <Input
                  aria-label="ราคา"
                  type="number"
                  min={0}
                  value={v.price}
                  placeholder="ราคา"
                  onChange={(e) => setVariant(i, { price: e.target.value })}
                />
                <Input
                  aria-label="สต๊อกตั้งต้น"
                  type="number"
                  min={0}
                  value={v.stock}
                  placeholder="สต๊อก"
                  disabled={Boolean(editing && v.id)}
                  title={
                    editing && v.id
                      ? "สต๊อกของตัวเดิมแก้ผ่านหน้า สต๊อก"
                      : "สต๊อกตั้งต้น"
                  }
                  onChange={(e) => setVariant(i, { stock: e.target.value })}
                />
                <button
                  type="button"
                  title="ลบตัวเลือกนี้"
                  aria-label="ลบตัวเลือกนี้"
                  disabled={form.variants.length <= 1}
                  onClick={() =>
                    set(
                      "variants",
                      form.variants.filter((_, xi) => xi !== i),
                    )
                  }
                  className="grid size-8 place-items-center rounded-md text-stone transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                set("variants", [...form.variants, { ...EMPTY_VARIANT }])
              }
            >
              <Plus className="size-4" aria-hidden /> เพิ่มตัวเลือก
            </Button>
          </div>

          {/* ── ราคาอ้างอิง (ใช้กับ feed calculator) ── */}
          <div className="space-y-1.5">
            <Label htmlFor="p-price">
              ราคาอ้างอิง/กก. (ใช้กับเครื่องคำนวณอาหาร — เว้นว่างได้)
            </Label>
            <Input
              id="p-price"
              type="number"
              min={0}
              value={form.pricePerKg}
              onChange={(e) => set("pricePerKg", e.target.value)}
              placeholder="0"
            />
          </div>

          {/* ── ตัวเลือกบนหน้าร้าน (เปิด/ปิดรายสินค้า) ── */}
          <div className="space-y-2">
            <Label>การแสดงผลบนหน้าร้าน</Label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-carbon/10 bg-bone px-3 py-2.5">
              <span>
                <span className="block text-sm text-carbon">
                  ตัวเลือกให้ลูกค้าเลือก (variants)
                </span>
                <span className="block text-xs text-stone">
                  ปิดแล้วลูกค้าซื้อได้เฉพาะตัวเลือกมาตรฐาน (ไม่มี choice)
                </span>
              </span>
              <Checkbox
                checked={form.sizeChoice}
                onCheckedChange={(v) => set("sizeChoice", v)}
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-carbon/10 bg-bone px-3 py-2.5">
              <span>
                <span className="block text-sm text-carbon">
                  ตัวเลือกการบริโภค (สมัครรายรอบ)
                </span>
                <span className="block text-xs text-stone">
                  ปิดแล้วสินค้านี้ซื้อครั้งเดียวเท่านั้น ไม่โชว์ตัวเลือก 4/6/8 สัปดาห์
                </span>
              </span>
              <Checkbox
                checked={form.subscriptionChoice}
                onCheckedChange={(v) => set("subscriptionChoice", v)}
              />
            </label>
          </div>
        </div>
      </FormDialog>

      <MediaPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={(item) => set("image", item.url)}
        title="เลือกรูปสินค้าจากมีเดีย"
      />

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
