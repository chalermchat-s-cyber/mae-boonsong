import { Inbox, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Canonical empty / no-results state. Same chrome as the table's built-in empty
 * (round muted icon chip → title → muted description) so grids, cards and tables
 * all read as one system. Pass `bordered` for a standalone dashed-card empty.
 */
export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  bordered = false,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  bordered?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2.5 px-6 py-14 text-center",
        bordered && "rounded-xl border border-dashed border-border/70 bg-muted/20",
        className,
      )}
    >
      <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description ? (
        <p className="max-w-xs text-xs text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-1.5">{action}</div> : null}
    </div>
  );
}
