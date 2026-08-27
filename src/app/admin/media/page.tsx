"use client";

import * as React from "react";
import { Check, Copy, Images, Trash2, Upload } from "lucide-react";

import { PageHead, StatusPill } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { BulkActionBar } from "@/components/ui/bulk-action-bar";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useViewMode } from "@/components/ui/view-toggle";
import {
  DataTable,
  type ColumnDef,
  type DataTableFilter,
} from "@/components/ui/data-table";
import { cn } from "@/lib/utils";
import type { MediaItem } from "../_data";

function fmtSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
  if (bytes >= 1_000) return `${Math.round(bytes / 1_000)} KB`;
  return `${bytes} B`;
}

function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      title={copied ? "คัดลอกแล้ว" : "คัดลอก URL"}
      aria-label="คัดลอก URL"
      onClick={() => {
        void navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-rust focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
    >
      {copied ? (
        <Check className="size-4 text-rust" aria-hidden />
      ) : (
        <Copy className="size-4" aria-hidden />
      )}
    </button>
  );
}

const COLUMNS: ColumnDef<MediaItem>[] = [
  {
    id: "name",
    header: "ไฟล์",
    accessor: (m) => m.name,
    sortable: true,
    hideable: false,
    width: "18rem",
    cell: (m) => (
      <div className="flex items-center gap-3">
        <div className="size-11 shrink-0 overflow-hidden rounded-md border border-carbon/10 bg-bone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={m.url} alt="" className="size-full object-cover" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium text-carbon">{m.name}</p>
          <p className="truncate font-mono text-[11px] text-stone">{m.url}</p>
        </div>
      </div>
    ),
  },
  {
    id: "type",
    header: "ประเภท",
    accessor: (m) => m.type,
    cell: (m) => (
      <span className="font-mono text-xs text-stone">{m.type}</span>
    ),
  },
  {
    id: "size",
    header: "ขนาด",
    accessor: (m) => m.size,
    sortable: true,
    align: "right",
    cell: (m) => <span className="tabular-nums">{fmtSize(m.size)}</span>,
  },
  {
    id: "source",
    header: "ที่มา",
    accessor: (m) => (m.source === "catalog" ? "ภาพสินค้า" : "อัปโหลด"),
    cell: (m) =>
      m.source === "catalog" ? (
        <StatusPill tone="muted">ภาพสินค้า</StatusPill>
      ) : (
        <StatusPill tone="info">อัปโหลด</StatusPill>
      ),
  },
  {
    id: "by",
    header: "โดย",
    accessor: (m) => m.by,
    cell: (m) => <span className="text-stone">{m.by}</span>,
  },
  {
    id: "uploadedAt",
    header: "วันที่",
    accessor: (m) => m.uploadedAt,
    sortable: true,
    cell: (m) => <span className="text-stone">{m.uploadedAt}</span>,
  },
];

const FILTERS: DataTableFilter<MediaItem>[] = [
  {
    id: "source",
    label: "ที่มา",
    accessor: (m) => m.source,
    options: [
      { value: "upload", label: "อัปโหลดเอง" },
      { value: "catalog", label: "ภาพสินค้า" },
    ],
  },
];

export default function AdminMedia() {
  // Library lives behind /api/admin/media; bytes go to the storage adapter
  // (public/uploads now → Supabase Storage bucket per the roadmap).
  const [rows, setRows] = React.useState<MediaItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [uploading, setUploading] = React.useState(false);
  const [view, setView] = useViewMode("admin-media", "table");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const refresh = React.useCallback(() => {
    void fetch("/api/admin/media")
      .then((res) => res.json())
      .then((data) => {
        setRows(data);
        setLoading(false);
      });
  }, []);
  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const [pendingDelete, setPendingDelete] = React.useState<MediaItem[] | null>(
    null,
  );
  const [deleteError, setDeleteError] = React.useState("");
  const clearSelectionRef = React.useRef<(() => void) | null>(null);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append("file", file);
      await fetch("/api/admin/media", { method: "POST", body: form });
    }
    setUploading(false);
    refresh();
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleteError("");
    const res = await fetch("/api/admin/media", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: pendingDelete.map((m) => m.id) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setDeleteError(
        typeof data.error === "string" ? data.error : "ลบรูปภาพไม่สำเร็จ",
      );
      return;
    }
    clearSelectionRef.current?.();
    setPendingDelete(null);
    refresh();
  };

  // พื้นที่เก็บข้อมูลรวมทั้งคลัง (แยกส่วนที่อัปโหลดเองให้เห็นด้วย)
  const totalBytes = rows.reduce((s, m) => s + m.size, 0);
  const uploadBytes = rows
    .filter((m) => m.source === "upload")
    .reduce((s, m) => s + m.size, 0);

  return (
    <>
      <PageHead
        title="รูปภาพ"
        action={
          !loading ? (
            <div className="text-right">
              <p className="text-sm text-stone">
                พื้นที่เก็บข้อมูลทั้งหมด{" "}
                <span className="font-semibold text-carbon">
                  {fmtSize(totalBytes)}
                </span>{" "}
                · {rows.length} ไฟล์
              </p>
              <p className="text-xs text-stone">
                อัปโหลดเอง {fmtSize(uploadBytes)} · ภาพสินค้า{" "}
                {fmtSize(totalBytes - uploadBytes)}
              </p>
            </div>
          ) : undefined
        }
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = "";
        }}
      />

      <DataTable
        columns={COLUMNS}
        data={rows}
        getRowKey={(m) => m.id}
        sortable
        searchable
        searchPlaceholder="ค้นหาไฟล์"
        filters={FILTERS}
        columnToggle
        stickyHeader
        stickyFirstColumn
        pageSize={12}
        mobileInfiniteScroll
        selectable
        loading={loading}
        view={view}
        onViewChange={setView}
        cardGridClassName="grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
        cardRender={(m, ctx) => (
          // div ไม่ใช่ button — ข้างในมี Checkbox (button) ซ้อนอยู่ ห้าม button-in-button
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
                ctx.selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
              )}
            >
              <Checkbox
                checked={ctx.selected}
                onCheckedChange={ctx.toggleSelected}
                aria-label="เลือกไฟล์นี้"
              />
            </span>
            <span className="block aspect-square w-full bg-bone">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={m.url}
                alt={m.name}
                className="size-full object-cover"
                loading="lazy"
              />
            </span>
            <span className="block border-t border-border/60 px-2.5 py-2">
              <span className="block truncate text-xs font-medium text-carbon">
                {m.name}
              </span>
              <span className="mt-0.5 block text-[11px] text-stone">
                {fmtSize(m.size)} ·{" "}
                {m.source === "catalog" ? "ภาพสินค้า" : "อัปโหลด"}
              </span>
            </span>
          </div>
        )}
        rowActions={{
          extra: (m) => <CopyUrlButton url={m.url} />,
          onDelete: (m) => {
            clearSelectionRef.current = null;
            setDeleteError("");
            setPendingDelete([m]);
          },
        }}
        toolbar={
          <Button
            type="button"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" aria-hidden />
            {uploading ? "กำลังอัปโหลด…" : "อัปโหลดไฟล์"}
          </Button>
        }
        emptyState={
          <EmptyState
            icon={Images}
            title="ไม่พบไฟล์"
            description="ยังไม่มีไฟล์ที่ตรงกับเงื่อนไข — อัปโหลดภาพแรกได้จากปุ่มขวาบน"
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

      <ConfirmDeleteDialog
        open={pendingDelete != null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDelete(null);
            setDeleteError("");
          }
        }}
        itemType="ไฟล์"
        itemName={
          pendingDelete?.length === 1
            ? pendingDelete[0].name
            : `${pendingDelete?.length ?? 0} ไฟล์`
        }
        disabledReason={deleteError || null}
        onConfirm={confirmDelete}
      />
    </>
  );
}
