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
          // scrollable: ถอด padding รวมของ modal ออก แล้วให้แต่ละส่วนถือ padding
          // ของตัวเอง — header ติดขอบบน / footer ติดขอบล่าง / ตัว body เป็น
          // scroll container เต็มความกว้าง ทำให้ scrollbar ชิดขอบ modal จริงๆ
          scrollable && "flex max-h-[85vh] flex-col gap-0 p-0",
          className,
        )}
      >
        <DialogHeader
          className={cn(
            scrollable && "shrink-0 border-b border-border/60 px-6 pb-4 pt-6",
            headerClassName,
          )}
        >
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : null}
        </DialogHeader>
        {children ? (
          <div
            className={cn(
              scrollable
                ? "flex-1 overflow-y-auto px-6 py-4"
                : "flex flex-col gap-4 py-1",
              bodyClassName,
            )}
          >
            {children}
          </div>
        ) : null}
        {footer ? (
          <DialogFooter
            className={cn(
              "gap-2",
              scrollable && "shrink-0 border-t border-border/60 px-6 py-4",
              footerClassName,
            )}
          >
            {footer}
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
