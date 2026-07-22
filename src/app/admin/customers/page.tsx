"use client";

import * as React from "react";
import { Plus, Repeat, Trash2, Users } from "lucide-react";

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
import {
  CUSTOMERS,
  LOGIN_PROVIDER,
  thb,
  type Customer,
  type LoginProvider,
} from "../_data";

type CustomerForm = {
  name: string;
  email: string;
  subscriber: "sub" | "normal";
};

const EMPTY_FORM: CustomerForm = { name: "", email: "", subscriber: "normal" };

const COLUMNS: ColumnDef<Customer>[] = [
  {
    id: "name",
    header: "ลูกค้า",
    accessor: (c) => c.name,
    sortable: true,
    hideable: false,
    width: "14rem",
    cell: (c) => (
      <div className="flex items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-rust/10 text-xs font-semibold text-rust">
          {c.name.trim().charAt(0)}
        </div>
        <span className="font-medium text-carbon">{c.name}</span>
      </div>
    ),
  },
  {
    id: "email",
    header: "อีเมล",
    accessor: (c) => c.email,
    cell: (c) => <span className="text-stone">{c.email}</span>,
  },
  {
    id: "orders",
    header: "ออเดอร์",
    accessor: (c) => c.orders,
    sortable: true,
    align: "center",
    cell: (c) => <span className="tabular-nums">{c.orders}</span>,
  },
  {
    id: "spent",
    header: "ใช้จ่ายรวม",
    accessor: (c) => c.spent,
    sortable: true,
    align: "right",
    cell: (c) => <>฿{thb(c.spent)}</>,
  },
  {
    id: "subscriber",
    header: "สมาชิก",
    accessor: (c) => (c.subscriber ? "รายรอบ" : "ทั่วไป"),
    cell: (c) =>
      c.subscriber ? (
        <StatusPill tone="warning">
          <Repeat className="mr-1 size-3" aria-hidden /> รายรอบ
        </StatusPill>
      ) : (
        <StatusPill tone="muted">ทั่วไป</StatusPill>
      ),
  },
  {
    id: "provider",
    header: "เข้าสู่ระบบผ่าน",
    accessor: (c) => LOGIN_PROVIDER[c.provider].th,
    cell: (c) => {
      const p = LOGIN_PROVIDER[c.provider];
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-carbon/10 px-2.5 py-0.5 text-xs text-carbon">
          <span className={`size-1.5 rounded-full ${p.dot}`} aria-hidden />
          {p.th}
        </span>
      );
    },
  },
  {
    id: "lastLogin",
    header: "ใช้งานล่าสุด",
    accessor: (c) => c.lastLogin,
    sortable: true,
    cell: (c) => (
      <div className="leading-tight">
        <p className="tabular-nums text-carbon">{c.lastLogin}</p>
        <p className="text-xs text-stone">{c.lastDevice}</p>
      </div>
    ),
  },
  {
    id: "joined",
    header: "สมัครเมื่อ",
    accessor: (c) => c.joined,
    sortable: true,
    cell: (c) => <span className="text-stone">{c.joined}</span>,
  },
];

const FILTERS: DataTableFilter<Customer>[] = [
  {
    id: "subscriber",
    label: "ประเภทสมาชิก",
    accessor: (c) => (c.subscriber ? "sub" : "normal"),
    options: [
      { value: "sub", label: "สมาชิกรายรอบ" },
      { value: "normal", label: "ลูกค้าทั่วไป" },
    ],
  },
  {
    id: "provider",
    label: "ช่องทางเข้าสู่ระบบ",
    type: "multi",
    accessor: (c) => c.provider,
    options: (Object.keys(LOGIN_PROVIDER) as LoginProvider[]).map((id) => ({
      value: id,
      label: LOGIN_PROVIDER[id].th,
    })),
  },
];

export default function AdminCustomers() {
  // Mock customer list held in state so create/edit/delete demo the real flow.
  const [rows, setRows] = React.useState<Customer[]>(CUSTOMERS);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Customer | null>(null);
  const [form, setForm] = React.useState<CustomerForm>(EMPTY_FORM);
  const set = <K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const [pendingDelete, setPendingDelete] = React.useState<Customer[] | null>(
    null,
  );
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      name: c.name,
      email: c.email,
      subscriber: c.subscriber ? "sub" : "normal",
    });
    setDialogOpen(true);
  };

  const save = () => {
    const subscriber = form.subscriber === "sub";
    if (editing) {
      setRows((prev) =>
        prev.map((c) =>
          c.id === editing.id
            ? {
                ...c,
                name: form.name.trim() || c.name,
                email: form.email.trim() || c.email,
                subscriber,
              }
            : c,
        ),
      );
    } else {
      setRows((prev) => [
        {
          id: `c-${Date.now()}`,
          name: form.name.trim() || "ลูกค้าใหม่",
          email: form.email.trim() || "customer@example.com",
          orders: 0,
          spent: 0,
          subscriber,
          joined: new Date().toISOString().slice(0, 10),
          provider: "email",
          lastLogin: "—",
          lastDevice: "ยังไม่เคยเข้าสู่ระบบ",
        },
        ...prev,
      ]);
    }
    setDialogOpen(false);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const ids = new Set(pendingDelete.map((c) => c.id));
    setRows((prev) => prev.filter((c) => !ids.has(c.id)));
    clearSelectionRef.current?.();
    setPendingDelete(null);
  };

  return (
    <>
      <PageHead eyebrow="People" title="ลูกค้า" />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(c) => c.id}
        sortable
        searchable
        searchPlaceholder="ค้นหาลูกค้า"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        rowActions={{
          onEdit: openEdit,
          onDelete: (c) => {
            clearSelectionRef.current = null;
            setPendingDelete([c]);
          },
        }}
        toolbar={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="size-4" aria-hidden /> เพิ่มลูกค้า
          </Button>
        }
        emptyState={
          <EmptyState
            icon={Users}
            title="ไม่พบลูกค้า"
            description="ยังไม่มีลูกค้าที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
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
        title={editing ? "แก้ไขลูกค้า" : "เพิ่มลูกค้า"}
        description={
          editing
            ? `แก้ไขข้อมูลของ "${editing.name}"`
            : "เพิ่มลูกค้าใหม่เข้าระบบด้วยตนเอง"
        }
        onSave={save}
        saveLabel={editing ? "บันทึก" : "เพิ่มลูกค้า"}
        saveIcon={editing ? undefined : <Plus className="size-4" aria-hidden />}
      >
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="c-name">ชื่อ</Label>
            <Input
              id="c-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="ชื่อ-นามสกุล"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c-email">อีเมล</Label>
            <Input
              id="c-email"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label>ประเภทสมาชิก</Label>
            <Select
              value={form.subscriber}
              onValueChange={(v) =>
                set("subscriber", v as CustomerForm["subscriber"])
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">ลูกค้าทั่วไป</SelectItem>
                <SelectItem value="sub">สมาชิกรายรอบ</SelectItem>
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
        itemType="ลูกค้า"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].name
            : `${pendingDelete?.length ?? 0} รายชื่อ`
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
