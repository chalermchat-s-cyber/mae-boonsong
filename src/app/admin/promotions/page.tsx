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

  const refresh = React.useCallback(() => {
    void fetch("/api/admin/promotions")
      .then((res) => res.json())
      .then((data) => {
        setRows(data);
        setLoading(false);
      });
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Promo | null>(null);
  const [form, setForm] = React.useState<PromoForm>(EMPTY_FORM);
  const set = <K extends keyof PromoForm>(key: K, value: PromoForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const [pendingDelete, setPendingDelete] = React.useState<Promo[] | null>(null);
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (p: Promo) => {
    setEditing(p);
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
    const payload = {
      code: form.code,
      type: form.type,
      scope: form.scope,
      limit: form.limit,
      active: form.active === "on",
    };
    await fetch(
      editing
        ? `/api/admin/promotions/${editing.code}`
        : "/api/admin/promotions",
      {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    setDialogOpen(false);
    void refresh();
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await fetch("/api/admin/promotions", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codes: pendingDelete.map((p) => p.code) }),
    });
    clearSelectionRef.current?.();
    setPendingDelete(null);
    void refresh();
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
        title={editing ? "แก้ไขโค้ด" : "สร้างโค้ดส่วนลด"}
        description={
          editing
            ? `แก้ไขรายละเอียดของ "${editing.code}"`
            : "กำหนดโค้ด เงื่อนไข และจำนวนสิทธิ์"
        }
        onSave={save}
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
                <SelectItem value="on">ใช้งาน</SelectItem>
                <SelectItem value="off">ปิด</SelectItem>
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
        itemType="โค้ดส่วนลด"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].code
            : `${pendingDelete?.length ?? 0} โค้ด`
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
