"use client";

import type { ScopeItemDefinition, ScopeItemId } from "@/types/scope";

interface ScopeItemCardProps {
  item: ScopeItemDefinition;
  checked: boolean;
  onToggle: (id: ScopeItemId) => void;
}

export function ScopeItemCard({
  item,
  checked,
  onToggle,
}: ScopeItemCardProps) {
  const inputId = `scope-item-${item.id}`;

  return (
    <label
      htmlFor={inputId}
      className={`flex cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-colors ${
        checked
          ? "border-primary/50 bg-primary/5"
          : "border-border/60 bg-card hover:bg-muted/30"
      }`}
    >
      <input
        id={inputId}
        type="checkbox"
        checked={checked}
        onChange={() => onToggle(item.id)}
        className="mt-0.5 size-4 rounded border-border text-primary focus:ring-primary"
      />
      <div className="flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-medium text-foreground">
            {item.name}
          </span>
          <span className="rounded bg-muted px-1 text-[10px] font-mono text-muted-foreground">
            {item.unit}
          </span>
          {item.badge && (
            <span className="rounded bg-primary/10 px-1 text-[9px] font-medium text-primary">
              {item.badge}
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground leading-tight">
          {item.description}
        </p>
      </div>
    </label>
  );
}
