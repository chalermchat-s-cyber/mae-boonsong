"use client";

import * as React from "react";
import { Plus, Trash2, UserCog } from "lucide-react";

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
  USERS,
  USER_ROLE,
  LOGIN_PROVIDER,
  type AdminUser,
  type LoginProvider,
  type UserRole,
  type UserStatus,
} from "../_data";

type UserForm = {
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
};

const EMPTY_FORM: UserForm = {
  name: "",
  email: "",
  role: "staff",
  status: "active",
};

const COLUMNS: ColumnDef<AdminUser>[] = [
  {
    id: "name",
    header: "ผู้ใช้",
    accessor: (u) => u.name,
    sortable: true,
    hideable: false,
    width: "14rem",
    cell: (u) => (
      <div className="flex items-center gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-full bg-carbon/[0.06] text-xs font-semibold text-carbon">
          {u.name.trim().charAt(0)}
        </div>
        <span className="font-medium text-carbon">{u.name}</span>
      </div>
    ),
  },
  {
    id: "email",
    header: "อีเมล",
    accessor: (u) => u.email,
    cell: (u) => <span className="text-stone">{u.email}</span>,
  },
  {
    id: "role",
    header: "บทบาท",
    accessor: (u) => USER_ROLE[u.role].th,
    cell: (u) => (
      <StatusPill tone={USER_ROLE[u.role].tone}>{USER_ROLE[u.role].th}</StatusPill>
    ),
  },
  {
    id: "status",
    header: "สถานะ",
    accessor: (u) => (u.status === "active" ? "ใช้งาน" : "ระงับ"),
    cell: (u) =>
      u.status === "active" ? (
        <StatusPill tone="success">ใช้งาน</StatusPill>
      ) : (
        <StatusPill tone="muted">ระงับ</StatusPill>
      ),
  },
  {
    id: "provider",
    header: "เข้าสู่ระบบผ่าน",
    accessor: (u) => LOGIN_PROVIDER[u.provider].th,
    cell: (u) => {
      const p = LOGIN_PROVIDER[u.provider];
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
    accessor: (u) => u.lastLogin,
    sortable: true,
    cell: (u) => (
      <div className="leading-tight">
        <p className="tabular-nums text-carbon">{u.lastLogin}</p>
        <p className="text-xs text-stone">{u.lastDevice}</p>
      </div>
    ),
  },
  {
    id: "joined",
    header: "เข้าร่วมเมื่อ",
    accessor: (u) => u.joined,
    sortable: true,
    cell: (u) => <span className="text-stone">{u.joined}</span>,
  },
];

const FILTERS: DataTableFilter<AdminUser>[] = [
  {
    id: "role",
    label: "บทบาท",
    type: "multi",
    accessor: (u) => u.role,
    options: (Object.keys(USER_ROLE) as UserRole[]).map((r) => ({
      value: r,
      label: USER_ROLE[r].th,
    })),
  },
  {
    id: "status",
    label: "สถานะบัญชี",
    accessor: (u) => u.status,
    options: [
      { value: "active", label: "ใช้งาน" },
      { value: "suspended", label: "ระงับ" },
    ],
  },
  {
    id: "provider",
    label: "ช่องทางเข้าสู่ระบบ",
    type: "multi",
    accessor: (u) => u.provider,
    options: (Object.keys(LOGIN_PROVIDER) as LoginProvider[]).map((id) => ({
      value: id,
      label: LOGIN_PROVIDER[id].th,
    })),
  },
];

export default function AdminUsers() {
  // Mock account list held in state so create/edit/delete demo the real flow.
  const [rows, setRows] = React.useState<AdminUser[]>(USERS);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminUser | null>(null);
  const [form, setForm] = React.useState<UserForm>(EMPTY_FORM);
  const set = <K extends keyof UserForm>(key: K, value: UserForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const [pendingDelete, setPendingDelete] = React.useState<AdminUser[] | null>(
    null,
  );
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (u: AdminUser) => {
    setEditing(u);
    setForm({ name: u.name, email: u.email, role: u.role, status: u.status });
    setDialogOpen(true);
  };

  const save = () => {
    if (editing) {
      setRows((prev) =>
        prev.map((u) =>
          u.id === editing.id
            ? {
                ...u,
                name: form.name.trim() || u.name,
                email: form.email.trim() || u.email,
                role: form.role,
                status: form.status,
              }
            : u,
        ),
      );
    } else {
      setRows((prev) => [
        {
          id: `u-${Date.now()}`,
          name: form.name.trim() || "ผู้ใช้ใหม่",
          email: form.email.trim() || "user@example.com",
          role: form.role,
          status: form.status,
          provider: "email",
          lastLogin: "—",
          lastDevice: "ยังไม่เคยเข้าสู่ระบบ",
          joined: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    }
    setDialogOpen(false);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const ids = new Set(pendingDelete.map((u) => u.id));
    setRows((prev) => prev.filter((u) => !ids.has(u.id)));
    clearSelectionRef.current?.();
    setPendingDelete(null);
  };

  return (
    <>
      <PageHead eyebrow="Accounts" title="ผู้ใช้" />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(u) => u.id}
        sortable
        searchable
        searchPlaceholder="ค้นหาผู้ใช้"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        rowActions={{
          onEdit: openEdit,
          onDelete: (u) => {
            clearSelectionRef.current = null;
            setPendingDelete([u]);
          },
          // Owner row is not deletable — mirrors real account systems.
          canDelete: (u) => u.role !== "owner",
        }}
        toolbar={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="size-4" aria-hidden /> เพิ่มผู้ใช้
          </Button>
        }
        emptyState={
          <EmptyState
            icon={UserCog}
            title="ไม่พบผู้ใช้"
            description="ยังไม่มีบัญชีที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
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
                setPendingDelete(selected.filter((u) => u.role !== "owner"));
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
        title={editing ? "แก้ไขผู้ใช้" : "เพิ่มผู้ใช้"}
        description={
          editing
            ? `แก้ไขบัญชีของ "${editing.name}"`
            : "สร้างบัญชีใหม่ — ระบบจะส่งอีเมลตั้งรหัสผ่านให้ผู้ใช้"
        }
        onSave={save}
        saveLabel={editing ? "บันทึก" : "เพิ่มผู้ใช้"}
        saveIcon={editing ? undefined : <Plus className="size-4" aria-hidden />}
      >
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="u-name">ชื่อ</Label>
            <Input
              id="u-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="ชื่อ-นามสกุล"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u-email">อีเมล</Label>
            <Input
              id="u-email"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>บทบาท</Label>
              <Select
                value={form.role}
                onValueChange={(v) => set("role", v as UserRole)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(USER_ROLE) as UserRole[]).map((r) => (
                    <SelectItem
                      key={r}
                      value={r}
                      disabled={r === "owner" && editing?.role !== "owner"}
                    >
                      {USER_ROLE[r].th}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>สถานะ</Label>
              <Select
                value={form.status}
                onValueChange={(v) => set("status", v as UserStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">ใช้งาน</SelectItem>
                  <SelectItem value="suspended">ระงับ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        itemType="ผู้ใช้"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].name
            : `${pendingDelete?.length ?? 0} บัญชี`
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
