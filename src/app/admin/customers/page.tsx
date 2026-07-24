"use client";

import * as React from "react";
import { Plus, Repeat, Trash2, Users } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { ProviderIcon } from "@/components/marks/ProviderIcon";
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
    align: "center",
    accessor: (c) => LOGIN_PROVIDER[c.provider].th,
    cell: (c) => (
      <ProviderIcon
        provider={c.provider}
        label={LOGIN_PROVIDER[c.provider].th}
        className="mx-auto"
      />
    ),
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
  // Customers live behind /api/admin/customers; mutations go through the API.
  const [rows, setRows] = React.useState<Customer[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [apiError, setApiError] = React.useState("");

  const refresh = React.useCallback(() => {
    void fetch("/api/admin/customers")
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body?.error ?? "โหลดข้อมูลลูกค้าไม่สำเร็จ");
        return body;
      })
      .then((data) => {
        setRows(data);
        setLoading(false);
      })
      .catch((error: unknown) => {
        setApiError(
          error instanceof Error ? error.message : "โหลดข้อมูลลูกค้าไม่สำเร็จ",
        );
        setLoading(false);
      });
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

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

  const save = async () => {
    setSaving(true);
    setApiError("");
    try {
      const response = await fetch(
        editing ? `/api/admin/customers/${editing.id}` : "/api/admin/customers",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            subscriber: form.subscriber === "sub",
          }),
        },
      );
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error ?? "บันทึกลูกค้าไม่สำเร็จ");
      setDialogOpen(false);
      refresh();
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "บันทึกลูกค้าไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setApiError("");
    try {
      const response = await fetch("/api/admin/customers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: pendingDelete.map((c) => c.id) }),
      });
      const body = await response.json();
      if (!response.ok && response.status !== 207) {
        throw new Error(body?.error ?? "ลบลูกค้าไม่สำเร็จ");
      }
      if (body.failed?.length) {
        setApiError(
          body.failed
            .map((item: { error: string }) => item.error)
            .join(" · "),
        );
      }
      clearSelectionRef.current?.();
      setPendingDelete(null);
      refresh();
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "ลบลูกค้าไม่สำเร็จ");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHead eyebrow="People" title="ลูกค้า" />

      {apiError ? (
        <p
          role="alert"
          className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {apiError}
        </p>
      ) : null}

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
        loading={loading}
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
        saving={saving}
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
        loading={deleting}
      />
    </>
  );
}
