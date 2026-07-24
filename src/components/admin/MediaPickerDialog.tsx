"use client";

import * as React from "react";
import { Images } from "lucide-react";

import { SharedDialog } from "@/components/ui/shared-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/app/admin/_data";

/**
 * เลือกรูปจาก media center — grid รูปทั้งคลัง คลิกเพื่อเลือกแล้วปิดเอง
 * ใช้ซ้ำได้ทุกจุดที่ต้องการรูป (สินค้า, QR, ฯลฯ)
 */
export function MediaPickerDialog({
  open,
  onOpenChange,
  onSelect,
  title = "เลือกรูปจากมีเดีย",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (item: MediaItem) => void;
  title?: string;
}) {
  const [items, setItems] = React.useState<MediaItem[] | null>(null);

  // เปิดเมื่อไหร่ค่อยดึงคลังล่าสุด — รายการเก่าโชว์ค้างไว้แว้บเดียวระหว่างรอ
  React.useEffect(() => {
    if (!open) return;
    void fetch("/api/admin/media")
      .then((res) => res.json())
      .then(setItems);
  }, [open]);

  return (
    <SharedDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="จัดการไฟล์เพิ่มเติมได้ที่เมนู มีเดีย"
      scrollable
      className="sm:max-w-2xl"
    >
      {items == null ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full rounded-md" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="grid place-items-center gap-2 py-10 text-center text-sm text-stone">
          <Images className="size-6" aria-hidden />
          ยังไม่มีไฟล์ในคลัง — อัปโหลดได้ที่เมนู มีเดีย
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {items.map((m) => (
            <button
              key={m.id}
              type="button"
              title={m.name}
              onClick={() => {
                onSelect(m);
                onOpenChange(false);
              }}
              className={cn(
                "group overflow-hidden rounded-md border border-carbon/10 bg-bone text-left transition-all",
                "hover:border-rust hover:ring-2 hover:ring-rust/25",
              )}
            >
              <span className="block aspect-square w-full">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.url}
                  alt={m.name}
                  className="size-full object-cover"
                  loading="lazy"
                />
              </span>
              <span className="block truncate px-2 py-1.5 text-[11px] text-stone">
                {m.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </SharedDialog>
  );
}
