"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Button } from "./button";
import { SharedDialog } from "./shared-dialog";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemName?: string;
  itemType?: string;
  trigger?: React.ReactNode;
  onConfirm: () => void;
  loading?: boolean;
  disabledReason?: string | false | null;
  className?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  confirmLabel?: React.ReactNode;
  cancelLabel?: React.ReactNode;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  itemName,
  itemType,
  trigger,
  onConfirm,
  loading,
  disabledReason,
  className,
  title,
  description,
  confirmLabel = "ลบ",
  cancelLabel = "ยกเลิก",
}: ConfirmDeleteDialogProps) {
  const fallbackDescription =
    itemName && itemType
      ? `ต้องการลบ "${itemName}" ใช่หรือไม่? การกระทำนี้ไม่สามารถยกเลิกได้`
      : undefined;

  return (
    <SharedDialog
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      title={title ?? `ลบ${itemType ?? ""}?`}
      description={
        disabledReason ? disabledReason : description ?? fallbackDescription
      }
      className={className ?? "max-w-sm"}
      footer={
        <>
          <Button
            variant="outline"
            disabled={!!loading}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            disabled={!!loading || !!disabledReason}
            onClick={onConfirm}
          >
            {loading && <Loader2 className="animate-spin" />}
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}
