"use client";

import { Icon } from "@/components/ui/icon";
import type { ActiveScope } from "@/types/scope";

interface ScopeIndicatorProps {
  activeScope: ActiveScope;
  onOpenModal: () => void;
  disabled?: boolean;
}

export function ScopeIndicator({
  activeScope,
  onOpenModal,
  disabled = false,
}: ScopeIndicatorProps) {
  const itemCount = activeScope.itemIds.length;
  const countLabel = itemCount === 1 ? "1 item" : `${itemCount} itens`;

  return (
    <div
      data-testid="scope-indicator"
      className="flex flex-wrap items-center justify-between gap-3 border-y py-4 text-sm"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
        <Icon
          name="tune"
          size={16}
          className="shrink-0 text-primary"
          aria-hidden="true"
        />
        <span className="shrink-0 font-medium">Escopo:</span>
        <span
          className="break-words font-semibold text-foreground"
          title={activeScope.name}
        >
          {activeScope.name}
        </span>
        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
          {countLabel}
        </span>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={onOpenModal}
        className="shrink-0 font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded px-1"
        aria-label={`Personalizar escopo de quantificação (atual: ${activeScope.name})`}
      >
        Personalizar
      </button>
    </div>
  );
}
