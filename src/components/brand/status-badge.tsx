import type { ReactNode } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

type StatusTone = "neutral" | "audit" | "success" | "error";

const toneClasses: Record<StatusTone, string> = {
  neutral: "border-border bg-muted text-foreground",
  audit: "border-audit/40 bg-audit-surface text-audit",
  success: "border-success/40 bg-success-surface text-success",
  error: "border-destructive/40 bg-error-surface text-destructive",
};

const toneIcons: Record<StatusTone, string> = {
  neutral: "info",
  audit: "warning",
  success: "check_circle",
  error: "error",
};

type StatusBadgeProps = {
  tone: StatusTone;
  children: ReactNode;
  className?: string;
};

/** A visible word accompanies every status color and icon. */
export function StatusBadge({ tone, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium leading-tight",
        toneClasses[tone],
        className,
      )}
    >
      <Icon name={toneIcons[tone]} size={16} />
      {children}
    </span>
  );
}
