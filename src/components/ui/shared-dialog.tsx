"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./dialog";

interface SharedDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  headerClassName?: string;
  bodyClassName?: string;
  footerClassName?: string;
  scrollable?: boolean;
}

export function SharedDialog({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  className,
  headerClassName,
  bodyClassName,
  footerClassName,
  scrollable,
}: SharedDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent
        className={cn(
          scrollable && "flex max-h-[85vh] flex-col",
          className,
        )}
      >
        <DialogHeader className={cn(scrollable && "shrink-0", headerClassName)}>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {children ? (
          <div
            className={cn(
              // px-1.5: กันขอบ focus-ring (3px) ของ input/editor ที่ชิดซ้าย/ขวาไม่ให้ถูก
              // overflow container clip ("ตกขอบ" ตอน active)
              scrollable
                ? "flex-1 overflow-y-auto px-1.5 py-2"
                : "flex flex-col gap-4 py-1",
              bodyClassName,
            )}
          >
            {children}
          </div>
        ) : null}
        {footer ? (
          <DialogFooter
            className={cn("gap-2", scrollable && "shrink-0", footerClassName)}
          >
            {footer}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
