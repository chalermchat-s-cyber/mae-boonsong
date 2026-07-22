"use client";

import * as React from "react";
import { ReceiptText, Repeat, Trash2 } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { FormDialog } from "@/components/ui/form-dialog";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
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
  ORDERS,
  ORDER_STATUS,
  thb,
  type Order,
  type OrderStatus,
} from "../_data";

const COLUMNS: ColumnDef<Order>[] = [
  {
    id: "id",
    header: "ออเดอร์",
    accessor: (o) => o.id,
    sortable: true,
    hideable: false,
    width: "8rem",
    cell: (o) => <span className="font-mono text-xs text-carbon">{o.id}</span>,
  },
  {
    id: "customer",
    header: "ลูกค้า",
    accessor: (o) => o.customer,
    sortable: true,
  },
  {
    id: "lines",
    header: "รายการ",
    // Search matches any product inside the order, not just the first shown.
    accessor: (o) => o.lines.map((l) => l.name).join(" "),
    cell: (o) => {
      const [first, ...rest] = o.lines;
      if (!first) return null;
      return (
        <div className="leading-tight">
          <p className="text-carbon">
            {first.name}
            {first.qty > 1 && (
              <span className="text-stone"> ×{first.qty}</span>
            )}
          </p>
          {rest.length > 0 && (
            <p className="text-xs text-stone">+ อีก {rest.length} รายการ</p>
          )}
        </div>
      );
    },
  },
  {
    id: "date",
    header: "วันที่",
    accessor: (o) => o.date,
    sortable: true,
    cell: (o) => <span className="text-stone">{o.date}</span>,
  },
  {
    id: "items",
    header: "ชิ้น",
    accessor: (o) => o.items,
    sortable: true,
    align: "center",
    cell: (o) => <span className="tabular-nums text-stone">{o.items}</span>,
  },
  {
    id: "total",
    header: "ยอดรวม",
    accessor: (o) => o.total,
    sortable: true,
    align: "right",
    cell: (o) => <>฿{thb(o.total)}</>,
  },
  {
    id: "type",
    header: "ประเภท",
    accessor: (o) => (o.subscription ? "รายรอบ" : "ครั้งเดียว"),
    cell: (o) =>
      o.subscription ? (
        <span className="inline-flex items-center gap-1 text-xs text-rust">
          <Repeat className="size-3" aria-hidden /> รายรอบ
        </span>
      ) : (
        <span className="text-xs text-stone">ครั้งเดียว</span>
      ),
  },
  {
    id: "status",
    header: "สถานะ",
    accessor: (o) => ORDER_STATUS[o.status].th,
    cell: (o) => (
      <StatusPill tone={ORDER_STATUS[o.status].tone}>
        {ORDER_STATUS[o.status].th}
      </StatusPill>
    ),
  },
];

const FILTERS: DataTableFilter<Order>[] = [
  {
    id: "status",
    label: "สถานะ",
    type: "multi",
    accessor: (o) => o.status,
    options: (Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => ({
      value: s,
      label: ORDER_STATUS[s].th,
    })),
  },
  {
    id: "type",
    label: "ประเภท",
    accessor: (o) => (o.subscription ? "sub" : "once"),
    options: [
      { value: "sub", label: "รายรอบ" },
      { value: "once", label: "ครั้งเดียว" },
    ],
  },
];

export default function AdminOrders() {
  // Mock orders held in state so status changes and deletes demo the real flow.
  const [rows, setRows] = React.useState<Order[]>(ORDERS);

  // details dialog (view lines + change status)
  const [viewing, setViewing] = React.useState<Order | null>(null);
  const [statusValue, setStatusValue] = React.useState<OrderStatus>("pending");

  // delete confirmation (single row or bulk selection)
  const [pendingDelete, setPendingDelete] = React.useState<Order[] | null>(null);
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const openDetails = (o: Order) => {
    setViewing(o);
    setStatusValue(o.status);
  };

  const saveDetails = () => {
    if (!viewing) return;
    setRows((prev) =>
      prev.map((o) => (o.id === viewing.id ? { ...o, status: statusValue } : o)),
    );
    setViewing(null);
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const ids = new Set(pendingDelete.map((o) => o.id));
    setRows((prev) => prev.filter((o) => !ids.has(o.id)));
    clearSelectionRef.current?.();
    setPendingDelete(null);
  };

  return (
    <>
      <PageHead eyebrow="Sales" title="ออเดอร์" />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(o) => o.id}
        onRowClick={openDetails}
        sortable
        searchable
        searchPlaceholder="ค้นหาออเดอร์"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        rowActions={{
          onEdit: openDetails,
          editLabel: "รายละเอียด",
          onDelete: (o) => {
            clearSelectionRef.current = null;
            setPendingDelete([o]);
          },
        }}
        emptyState={
          <EmptyState
            icon={ReceiptText}
            title="ไม่พบออเดอร์"
            description="ยังไม่มีออเดอร์ที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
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
        open={viewing != null}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
        title={`ออเดอร์ ${viewing?.id ?? ""}`}
        description={
          viewing
            ? `${viewing.customer} · ${viewing.date} · ${
                viewing.subscription ? "รายรอบ" : "ครั้งเดียว"
              }`
            : undefined
        }
        onSave={saveDetails}
        saveLabel="บันทึกสถานะ"
      >
        {viewing && (
          <>
            <div className="overflow-hidden rounded-md border border-carbon/10">
              {viewing.lines.map((l, i) => (
                <div
                  key={`${l.name}-${i}`}
                  className="flex items-center justify-between gap-3 border-b border-carbon/[0.07] bg-bone px-3 py-2.5 text-sm last:border-0"
                >
                  <span className="min-w-0 truncate text-carbon">{l.name}</span>
                  <span className="shrink-0 tabular-nums text-stone">
                    ×{l.qty}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 bg-paper px-3 py-2.5 text-sm font-semibold">
                <span className="text-carbon">ยอดรวม</span>
                <span className="tabular-nums text-carbon">
                  ฿{thb(viewing.total)}
                </span>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>สถานะออเดอร์</Label>
              <Select
                value={statusValue}
                onValueChange={(v) => setStatusValue(v as OrderStatus)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {ORDER_STATUS[s].th}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        itemType="ออเดอร์"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].id
            : `${pendingDelete?.length ?? 0} รายการ`
        }
        onConfirm={confirmDelete}
      />
    </>
  );
}
