"use client";

import { Loader2 } from "lucide-react";
import { Button } from "./button";
import { SharedDialog } from "./shared-dialog";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  onSave: () => void;
  saving?: boolean;
  saveLabel?: string;
  /** Icon shown before saveLabel on the primary button (e.g. <Plus />) */
  saveIcon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** When true, body scrolls independently inside a max-height container */
  scrollable?: boolean;
}

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  onSave,
  saving,
  saveLabel = "บันทึก",
  saveIcon,
  children,
  className,
  scrollable,
}: FormDialogProps) {
  return (
    <SharedDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      className={className}
      scrollable={scrollable}
      footer={
        <>
          <Button
            variant="outline"
            disabled={!!saving}
            onClick={() => onOpenChange(false)}
          >
            ยกเลิก
          </Button>
          <Button disabled={!!saving} onClick={onSave}>
            {saving ? <Loader2 className="animate-spin" /> : saveIcon}
            {saving ? "กำลังบันทึก..." : saveLabel}
          </Button>
        </>
      }
    >
      {children}
    </SharedDialog>
  );
}
