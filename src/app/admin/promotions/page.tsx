"use client";

import * as React from "react";
import { Plus, Tag, Trash2 } from "lucide-react";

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
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DataTable,
  type ColumnDef,
  type DataTableFilter,
} from "@/components/ui/data-table";
import type { Promo } from "../_data";

type PromoForm = {
  code: string;
  type: string;
  scope: string;
  limit: string;
  active: "on" | "off";
};

const EMPTY_FORM: PromoForm = {
  code: "",
  type: "",
  scope: "",
  limit: "ไม่จำกัด",
  active: "on",
};

const COLUMNS: ColumnDef<Promo>[] = [
  {
    id: "code",
    header: "โค้ด",
    accessor: (p) => p.code,
    sortable: true,
    hideable: false,
    width: "9rem",
    cell: (p) => (
      <span className="font-mono text-xs font-medium text-carbon">{p.code}</span>
    ),
  },
  {
    id: "type",
    header: "ส่วนลด",
    accessor: (p) => p.type,
  },
  {
    id: "scope",
    header: "เงื่อนไข",
    accessor: (p) => p.scope,
    cell: (p) => <span className="text-stone">{p.scope}</span>,
  },
  {
    id: "used",
    header: "ใช้ไป",
    accessor: (p) => p.used,
    sortable: true,
    align: "center",
    cell: (p) => <span className="tabular-nums">{p.used}</span>,
  },
  {
    id: "limit",
    header: "จำกัด",
    accessor: (p) => p.limit,
    cell: (p) => <span className="text-stone">{p.limit}</span>,
  },
  {
    id: "active",
    header: "สถานะ",
    accessor: (p) => (p.active ? "ใช้งาน" : "ปิด"),
    cell: (p) => (
      <StatusPill tone={p.active ? "success" : "muted"}>
        {p.active ? "ใช้งาน" : "ปิด"}
      </StatusPill>
    ),
  },
];

const FILTERS: DataTableFilter<Promo>[] = [
  {
    id: "active",
    label: "สถานะโค้ด",
    accessor: (p) => (p.active ? "on" : "off"),
    options: [
      { value: "on", label: "ใช้งาน" },
      { value: "off", label: "ปิดแล้ว" },
    ],
  },
];

export default function AdminPromotions() {
  // Promo codes live behind /api/admin/promotions; mutations go through the API.
  const [rows, setRows] = React.useState<Promo[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState("");

  React.useEffect(() => {
    let cancelled = false;
    void fetch("/api/admin/promotions")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "โหลดโปรโมชันไม่สำเร็จ");
        }
        return data as Promo[];
      })
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error ? error.message : "โหลดโปรโมชันไม่สำเร็จ",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Promo | null>(null);
  const [form, setForm] = React.useState<PromoForm>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const set = <K extends keyof PromoForm>(key: K, value: PromoForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const [pendingDelete, setPendingDelete] = React.useState<Promo[] | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState("");
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setDialogOpen(true);
  };

  const openEdit = (p: Promo) => {
    setEditing(p);
    setFormError("");
    setForm({
      code: p.code,
      type: p.type,
      scope: p.scope,
      limit: p.limit,
      active: p.active ? "on" : "off",
    });
    setDialogOpen(true);
  };

  const save = async () => {
    const code = form.code.trim().toUpperCase();
    if (!editing && !/^[A-Z0-9_-]{3,32}$/.test(code)) {
      setFormError(
        "โค้ดต้องมี 3–32 ตัว และใช้ได้เฉพาะ A–Z, 0–9, _ หรือ -",
      );
      return;
    }
    if (!form.type.trim() || !form.scope.trim() || !form.limit.trim()) {
      setFormError("กรอกส่วนลด เงื่อนไข และจำนวนสิทธิ์ให้ครบ");
      return;
    }
    const payload = {
      code,
      type: form.type.trim(),
      scope: form.scope.trim(),
      limit: form.limit.trim(),
      active: form.active === "on",
    };
    setSaving(true);
    setFormError("");
    try {
      const res = await fetch(
        editing
          ? `/api/admin/promotions/${encodeURIComponent(editing.code)}`
          : "/api/admin/promotions",
        {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data?.error === "code already exists"
            ? "โค้ดนี้มีอยู่แล้ว"
            : data?.error || "บันทึกโปรโมชันไม่สำเร็จ",
        );
      }
      setRows((current) =>
        editing
          ? current.map((promo) => (promo.code === editing.code ? data : promo))
          : [data, ...current],
      );
      setDialogOpen(false);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "บันทึกโปรโมชันไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await fetch("/api/admin/promotions", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codes: pendingDelete.map((p) => p.code) }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "ลบโปรโมชันไม่สำเร็จ");
      }
      const deleted = new Set(pendingDelete.map((promo) => promo.code));
      setRows((current) => current.filter((promo) => !deleted.has(promo.code)));
      clearSelectionRef.current?.();
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "ลบโปรโมชันไม่สำเร็จ",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHead eyebrow="Marketing" title="โปรโมชัน" />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(p) => p.code}
        sortable
        searchable
        searchPlaceholder="ค้นหาโค้ด"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        loading={loading}
        rowActions={{
          onEdit: openEdit,
          onDelete: (p) => {
            clearSelectionRef.current = null;
            setDeleteError("");
            setPendingDelete([p]);
          },
        }}
        toolbar={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="size-4" aria-hidden /> สร้างโค้ด
          </Button>
        }
        emptyState={
          <EmptyState
            icon={Tag}
            title="ไม่พบโปรโมชัน"
            description="ยังไม่มีโค้ดที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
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
                setDeleteError("");
                setPendingDelete(selected);
              }}
            >
              <Trash2 className="size-4" aria-hidden /> ลบที่เลือก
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
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "แก้ไขโค้ด" : "สร้างโค้ดส่วนลด"}
        description={
          editing
            ? `แก้ไขรายละเอียดของ "${editing.code}"`
            : "กำหนดโค้ด เงื่อนไข และจำนวนสิทธิ์"
        }
        onSave={save}
        saving={saving}
        saveLabel={editing ? "บันทึก" : "สร้างโค้ด"}
        saveIcon={editing ? undefined : <Plus className="size-4" aria-hidden />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="promo-code">โค้ด</Label>
            <Input
              id="promo-code"
              value={form.code}
              onChange={(e) => set("code", e.target.value)}
              placeholder="เช่น PETTO150"
              className="font-mono uppercase"
              disabled={editing != null}
              aria-invalid={Boolean(formError && !editing && !form.code.trim())}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-type">ส่วนลด</Label>
            <Input
              id="promo-type"
              value={form.type}
              onChange={(e) => set("type", e.target.value)}
              placeholder="เช่น ลด 12% หรือ ลด ฿150"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="promo-scope">เงื่อนไข</Label>
            <Input
              id="promo-scope"
              value={form.scope}
              onChange={(e) => set("scope", e.target.value)}
              placeholder="เช่น ยอดขั้นต่ำ ฿1,000"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="promo-limit">จำกัดสิทธิ์</Label>
            <Input
              id="promo-limit"
              value={form.limit}
              onChange={(e) => set("limit", e.target.value)}
              placeholder="เช่น 500 สิทธิ์ หรือ ไม่จำกัด"
            />
          </div>
          <div className="space-y-1.5">
            <Label>สถานะ</Label>
            <Select
              value={form.active}
              onValueChange={(v) => set("active", v as PromoForm["active"])}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="on">ใช้งาน</SelectItem>
                  <SelectItem value="off">ปิด</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {formError && (
            <p
              role="alert"
              className="text-sm text-destructive sm:col-span-2"
            >
              {formError}
            </p>
          )}
        </div>
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
        itemType="โค้ดส่วนลด"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].code
            : `${pendingDelete?.length ?? 0} โค้ด`
        }
        onConfirm={confirmDelete}
        loading={deleting}
        description={
          deleteError ? (
            <span className="text-destructive">{deleteError}</span>
          ) : undefined
        }
      />
    </>
  );
}
