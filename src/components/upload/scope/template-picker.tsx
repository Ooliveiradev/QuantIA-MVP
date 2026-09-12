"use client";

import type { MouseEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { TEMPLATE_PRESETS } from "@/lib/scope/presets";
import type { ScopeItemId, ScopePreset } from "@/types/scope";

interface TemplatePickerProps {
  selectedItemIds: readonly ScopeItemId[];
  userPresets: readonly ScopePreset[];
  onSelectTemplate: (preset: ScopePreset) => void;
  onDeleteUserPreset: (presetId: string, event: MouseEvent) => void;
}

export function TemplatePicker({
  selectedItemIds,
  userPresets,
  onSelectTemplate,
  onDeleteUserPreset,
}: TemplatePickerProps) {
  const sortedSelected = [...selectedItemIds].sort().join(",");

  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Modelos Sugeridos (Templates)
        </span>
        <span className="text-[11px] text-muted-foreground">
          Clique para carregar
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {TEMPLATE_PRESETS.map((preset) => {
          const isSelected =
            [...preset.itemIds].sort().join(",") === sortedSelected;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectTemplate(preset)}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-background hover:bg-muted text-foreground"
              }`}
            >
              <Icon
                name={isSelected ? "check_circle" : "bookmark"}
                size={14}
                className={isSelected ? "text-primary" : "text-muted-foreground"}
              />
              <span>{preset.name}</span>
              <span className="text-[10px] text-muted-foreground">
                ({preset.itemIds.length})
              </span>
            </button>
          );
        })}
      </div>

      {userPresets.length > 0 && (
        <div className="mt-3 pt-3 border-t border-border/40">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
            Meus Presets Salvos
          </span>
          <div className="flex flex-wrap gap-2">
            {userPresets.map((preset) => {
              const isSelected =
                [...preset.itemIds].sort().join(",") === sortedSelected;

              return (
                <div
                  key={preset.id}
                  className={`flex items-center gap-1 rounded-md border text-xs font-medium pl-2.5 pr-1 py-1 transition-colors ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background hover:bg-muted text-foreground"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(preset)}
                    className="flex items-center gap-1.5 focus:outline-none"
                  >
                    <Icon
                      name={isSelected ? "check_circle" : "person"}
                      size={14}
                      className={isSelected ? "text-primary" : "text-muted-foreground"}
                    />
                    <span>{preset.name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      ({preset.itemIds.length})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onDeleteUserPreset(preset.id, e)}
                    aria-label={`Excluir preset ${preset.name}`}
                    className="p-1 text-muted-foreground hover:text-destructive rounded"
                  >
                    <Icon name="delete" size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
