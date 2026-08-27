"use client";

import * as React from "react";
import { ReceiptText, Repeat, Trash2 } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Input } from "@/components/ui/input";
import { ORDER_STATUS, thb, type Order, type OrderStatus } from "../_data";
import {
  allowedUiTransitions,
  orderStatusErrorMessage,
} from "@/lib/order-status";

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const PAY_METHOD_TH = { bank: "โอนธนาคาร", promptpay: "PromptPay" } as const;

const COLUMNS: ColumnDef<Order>[] = [
  {
    id: "id",
    header: "รายการสั่งซื้อ",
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
      const [first] = o.lines;
      if (!first) return null;
      // 1 รายการ → รูป + ชื่อ; หลายรายการ → avatar ซ้อน + จำนวนรวม
      if (o.lines.length === 1) {
        return (
          <div className="flex items-center gap-2.5">
            <Avatar className="size-8 rounded-md border border-carbon/10 bg-bone">
              <AvatarImage src={first.image} alt="" />
              <AvatarFallback className="rounded-md bg-bone text-[10px]">
                {first.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-carbon">
              {first.name}
              {first.qty > 1 && <span className="text-stone"> ×{first.qty}</span>}
            </span>
          </div>
        );
      }
      const shown = o.lines.slice(0, 3);
      const extra = o.lines.length - shown.length;
      return (
        <div className="flex items-center gap-2.5">
          <div className="flex -space-x-2.5">
            {shown.map((l, i) => (
              <Avatar
                key={`${l.name}-${i}`}
                className="size-8 border-2 border-card bg-bone"
              >
                <AvatarImage src={l.image} alt="" title={l.name} />
                <AvatarFallback className="bg-bone text-[10px]">
                  {l.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
            ))}
            {extra > 0 && (
              <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-card bg-muted text-[10px] font-semibold text-stone">
                +{extra}
              </span>
            )}
          </div>
          <span className="text-xs text-stone">{o.lines.length} รายการ</span>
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

/**
 * Displays live orders from the admin API and provides order-detail, status,
 * payment-review, and cancellation controls.
 */
export default function AdminOrders() {
  // Orders live behind /api/admin/orders; status changes and deletes go through the API.
  const [rows, setRows] = React.useState<Order[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [apiError, setApiError] = React.useState("");

  const refresh = React.useCallback(() => {
    void fetch("/api/admin/orders")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error ?? "โหลดรายการสั่งซื้อไม่สำเร็จ");
        }
        return data;
      })
      .then((data) => {
        setRows(data);
        setLoading(false);
      })
      .catch((error: unknown) => {
        setApiError(
          error instanceof Error ? error.message : "โหลดรายการสั่งซื้อไม่สำเร็จ",
        );
        setLoading(false);
      });
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

  // details dialog (lines + discount breakdown + payment slip + status log)
  const [viewing, setViewing] = React.useState<Order | null>(null);
  const [statusValue, setStatusValue] = React.useState<OrderStatus>("pending");
  const [statusNote, setStatusNote] = React.useState("");

  // delete confirmation (single row or bulk selection)
  const [pendingDelete, setPendingDelete] = React.useState<Order[] | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  /** Opens an order and prepares its current status for editing. */
  const openDetails = (o: Order) => {
    setViewing(o);
    setStatusValue(o.status);
    setStatusNote("");
    setApiError("");
  };

  const statusOptions = React.useMemo(() => {
    if (!viewing) return [] as OrderStatus[];
    const next = allowedUiTransitions(viewing.status);
    return [viewing.status, ...next.filter((status) => status !== viewing.status)];
  }, [viewing]);

  /** Persists an allowed status transition and appends its audit note. */
  const saveDetails = async () => {
    if (!viewing) return;
    if (statusValue === viewing.status) {
      setApiError("กรุณาเลือกสถานะใหม่ก่อนบันทึก");
      return;
    }
    setSaving(true);
    setApiError("");
    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(viewing.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: statusValue, note: statusNote }),
        },
      );
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          orderStatusErrorMessage(String(body?.error ?? "บันทึกสถานะไม่สำเร็จ")),
        );
      }
      setViewing(null);
      refresh();
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : "บันทึกสถานะไม่สำเร็จ",
      );
    } finally {
      setSaving(false);
    }
  };

  /** Permanently deletes selected orders through the admin API. */
  const confirmDelete = async () => {
    if (!pendingDelete?.length) return;
    setDeleting(true);
    setApiError("");
    try {
      const response = await fetch("/api/admin/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: pendingDelete.map((o) => o.id) }),
      });
      const body = await response.json();
      if (!response.ok) {
        throw new Error(
          orderStatusErrorMessage(String(body?.error ?? "ลบรายการสั่งซื้อไม่สำเร็จ")),
        );
      }
      if (body.missing?.length) {
        setApiError(
          `ลบสำเร็จ ${body.deleted.length} รายการ · ไม่พบ ${body.missing.length} รายการ`,
        );
      }
      clearSelectionRef.current?.();
      setPendingDelete(null);
      refresh();
    } catch (error) {
      setApiError(
        error instanceof Error ? error.message : "ลบรายการสั่งซื้อไม่สำเร็จ",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHead title="รายการสั่งซื้อ" />

      {apiError && !viewing && (
        <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {apiError}
        </p>
      )}

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(o) => o.id}
        onRowClick={openDetails}
        sortable
        searchable
        searchPlaceholder="ค้นหารายการสั่งซื้อ"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={8}
        mobileInfiniteScroll
        selectable
        loading={loading}
        rowActions={{
          onEdit: openDetails,
          editLabel: "รายละเอียด",
          onDelete: (o) => {
            clearSelectionRef.current = null;
            setPendingDelete([o]);
          },
          deleteLabel: "ลบ",
        }}
        emptyState={
          <EmptyState
            icon={ReceiptText}
            title="ไม่พบรายการสั่งซื้อ"
            description="ยังไม่มีรายการสั่งซื้อที่ตรงกับเงื่อนไข ลองปรับตัวกรองหรือคำค้นหา"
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
        title={`รายการสั่งซื้อ ${viewing?.id ?? ""}`}
        description={
          viewing
            ? `${viewing.customer} · ${viewing.date} · ${
                viewing.subscription ? "รายรอบ" : "ครั้งเดียว"
              }`
            : undefined
        }
        onSave={saveDetails}
        saving={saving}
        saveLabel="บันทึกสถานะ"
        scrollable
      >
        {viewing && (
          <div className="space-y-4">
            {apiError && (
              <p className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {apiError}
              </p>
            )}
            {/* ── รายการ + ส่วนลด ── */}
            <div className="overflow-hidden rounded-md border border-carbon/10">
              {viewing.lines.map((l, i) => (
                <div
                  key={`${l.name}-${i}`}
                  className="flex items-center justify-between gap-3 border-b border-carbon/[0.07] bg-bone px-3 py-2.5 text-sm last:border-0"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Avatar className="size-8 rounded-md border border-carbon/10 bg-paper">
                      <AvatarImage src={l.image} alt="" />
                      <AvatarFallback className="rounded-md bg-paper text-[10px]">
                        {l.name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate text-carbon">{l.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-stone">
                    ×{l.qty}
                  </span>
                </div>
              ))}
              <div className="space-y-1 bg-paper px-3 py-2.5 text-sm">
                <div className="flex items-center justify-between text-stone">
                  <span>ยอดรวมย่อย</span>
                  <span className="tabular-nums">฿{thb(viewing.subtotal)}</span>
                </div>
                {viewing.discount > 0 && (
                  <div className="flex items-center justify-between text-rust">
                    <span>
                      ส่วนลด
                      {viewing.promoCode ? (
                        <span className="ml-1.5 rounded-sm bg-rust/10 px-1.5 py-0.5 font-mono text-[11px]">
                          {viewing.promoCode}
                        </span>
                      ) : viewing.subscription ? (
                        <span className="ml-1.5 text-xs">(สมาชิกรายรอบ)</span>
                      ) : null}
                    </span>
                    <span className="tabular-nums">
                      −฿{thb(viewing.discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-stone">
                  <span>ค่าจัดส่ง</span>
                  <span className="tabular-nums">
                    {viewing.shipping > 0 ? `฿${thb(viewing.shipping)}` : "ฟรี"}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-carbon/[0.07] pt-1.5 font-semibold text-carbon">
                  <span>ยอดสุทธิ</span>
                  <span className="tabular-nums">฿{thb(viewing.total)}</span>
                </div>
              </div>
            </div>

            {/* ── ที่อยู่จัดส่ง (เฉพาะรายการสั่งซื้อที่สั่งผ่านหน้าเว็บ) ── */}
            {viewing.delivery && (
              <div className="space-y-1.5">
                <Label>ที่อยู่จัดส่ง</Label>
                <div className="rounded-md border border-carbon/10 bg-bone p-3 text-sm">
                  <p className="font-medium text-carbon">
                    {viewing.delivery.name}
                    <span className="ml-2 font-mono text-xs text-stone">
                      {viewing.delivery.phone}
                    </span>
                  </p>
                  <p className="mt-0.5 whitespace-pre-line text-stone">
                    {viewing.delivery.address}
                  </p>
                  {viewing.delivery.note && (
                    <p className="mt-1 text-xs text-rust">
                      โน้ต: {viewing.delivery.note}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ── การชำระเงิน + สลิป ── */}
            <div className="space-y-1.5">
              <Label>การชำระเงิน</Label>
              <div className="rounded-md border border-carbon/10 bg-bone p-3 text-sm">
                {viewing.payment.method ? (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-carbon">
                        {PAY_METHOD_TH[viewing.payment.method]}
                      </p>
                      <p className="mt-0.5 text-xs text-stone">
                        {viewing.payment.slipUrl
                          ? "ลูกค้าแนบสลิปแล้ว — กดที่ภาพเพื่อดูเต็ม"
                          : "ยังไม่ได้แนบสลิป"}
                      </p>
                    </div>
                    {viewing.payment.slipUrl && (
                      <a
                        href={viewing.payment.slipUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block size-16 shrink-0 overflow-hidden rounded-md border border-carbon/10 bg-paper"
                        title="ดูสลิปเต็ม"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={viewing.payment.slipUrl}
                          alt="สลิปการชำระเงิน"
                          className="size-full object-cover"
                        />
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-stone">
                    ลูกค้ายังไม่เลือกวิธีชำระ / ยังไม่ชำระเงิน
                  </p>
                )}
              </div>
            </div>

            {/* ── status log (append-only) ── */}
            <div className="space-y-1.5">
              <Label>ประวัติสถานะ</Label>
              <div className="overflow-hidden rounded-md border border-carbon/10">
                {[...viewing.statusLog].reverse().map((entry, i) => (
                  <div
                    key={`${entry.at}-${i}`}
                    className="flex items-start justify-between gap-3 border-b border-carbon/[0.07] bg-bone px-3 py-2 text-sm last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <StatusPill tone={ORDER_STATUS[entry.status].tone}>
                          {ORDER_STATUS[entry.status].th}
                        </StatusPill>
                        {entry.note && (
                          <span className="text-xs text-stone">{entry.note}</span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-stone">
                        {fmtWhen(entry.at)} · {entry.by}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── เปลี่ยนสถานะ (บันทึกเป็น log ใหม่เสมอ) ── */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>เปลี่ยนสถานะเป็น</Label>
                {statusOptions.length <= 1 ? (
                  <p className="rounded-md border border-carbon/10 bg-bone px-3 py-2 text-sm text-stone">
                    รายการสั่งซื้อนี้อยู่ในสถานะสุดท้ายแล้ว ไม่สามารถเปลี่ยนต่อได้
                  </p>
                ) : (
                  <Select
                    value={statusValue}
                    onValueChange={(v) => setStatusValue(v as OrderStatus)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((s) => (
                        <SelectItem key={s} value={s}>
                          {ORDER_STATUS[s].th}
                          {s === viewing.status ? " (ปัจจุบัน)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="status-note">หมายเหตุ (ลง log)</Label>
                <Input
                  id="status-note"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="เช่น ตรวจสลิปแล้ว — อนุมัติ"
                />
              </div>
            </div>
          </div>
        )}
      </FormDialog>

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="ลบรายการสั่งซื้อถาวร?"
        description="รายการสั่งซื้อจะถูกลบออกจากระบบถาวร รวมประวัติสถานะและสลิป — สต็อกสินค้าจะถูกคืนอัตโนมัติ (ยกเว้นรายการสั่งซื้อที่ยกเลิกไปแล้ว)"
        itemType="รายการสั่งซื้อ"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].id
            : `${pendingDelete?.length ?? 0} รายการ`
        }
        confirmLabel="ลบถาวร"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </>
  );
}
