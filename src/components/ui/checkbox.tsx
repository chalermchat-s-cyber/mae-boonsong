"use client";

import * as React from "react";
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Lightweight controlled checkbox (no radix dependency — this repo doesn't ship
 * @radix-ui/react-checkbox, mirroring the local Switch primitive). Renders a
 * button with role="checkbox" and supports an `indeterminate` (mixed) state for
 * "select all" headers.
 */
function Checkbox({
  checked,
  indeterminate = false,
  onCheckedChange,
  className,
  disabled,
  ...props
}: {
  checked: boolean;
  indeterminate?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
  disabled?: boolean;
} & Omit<React.ComponentProps<"button">, "onChange">) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      disabled={disabled}
      data-state={
        indeterminate ? "indeterminate" : checked ? "checked" : "unchecked"
      }
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        // touch-target: 16px is the right *look* for a row checkbox but a poor
        // finger target — the utility widens only the tap area, on touch only.
        "touch-target peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input bg-background hover:border-primary/50",
        className,
      )}
      {...props}
    >
      {indeterminate ? (
        <Minus className="size-3" strokeWidth={3} aria-hidden />
      ) : checked ? (
        <Check className="size-3" strokeWidth={3} aria-hidden />
      ) : null}
    </button>
  );
}

export { Checkbox };
