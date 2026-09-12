"use client";

import type { MouseEvent } from "react";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import {
  SCOPE_ITEMS,
  TEMPLATE_PRESETS,
  agruparItensPorCategoria,
  encontrarPresetCorrespondente,
} from "@/lib/scope/presets";
import {
  excluirPresetUsuario,
  salvarPresetUsuario,
} from "@/lib/scope/storage";
import type { ActiveScope, ScopeItemId, ScopePreset } from "@/types/scope";
import { ScopeItemCard } from "./scope-item-card";
import { TemplatePicker } from "./template-picker";

interface ScopeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeScope: ActiveScope;
  userPresets: ScopePreset[];
  onApplyScope: (scope: ActiveScope) => void;
  onRefreshPresets?: () => void;
}

export function ScopeModal({
  open,
  onOpenChange,
  activeScope,
  userPresets,
  onApplyScope,
  onRefreshPresets,
}: ScopeModalProps) {
  const [selectedItemIds, setSelectedItemIds] = useState<ScopeItemId[]>(() => [
    ...activeScope.itemIds,
  ]);
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [errorFeedback, setErrorFeedback] = useState<string | null>(null);

  const saveCheckboxId = useId();
  const nameInputId = useId();

  const selectedSet = useMemo(
    () => new Set(selectedItemIds),
    [selectedItemIds],
  );

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setSelectedItemIds([...activeScope.itemIds]);
      setSaveAsPreset(false);
      setPresetName("");
      setErrorFeedback(null);
    }
    onOpenChange(nextOpen);
  }

  function handleToggleItem(id: ScopeItemId) {
    setErrorFeedback(null);
    setSelectedItemIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function handleSelectTemplate(preset: ScopePreset) {
    setErrorFeedback(null);
    setSelectedItemIds([...preset.itemIds]);
  }

  function handleDeleteUserPreset(presetId: string, event: MouseEvent) {
    event.stopPropagation();
    excluirPresetUsuario(presetId);
    onRefreshPresets?.();
  }

  function handleApply(isTemporary: boolean) {
    if (selectedItemIds.length === 0) {
      setErrorFeedback("Selecione ao menos um item para quantificar.");
      return;
    }

    if (saveAsPreset && !isTemporary) {
      const trimmed = presetName.trim();
      if (!trimmed) {
        setErrorFeedback("Informe um nome para salvar o seu preset.");
        return;
      }

      try {
        const saved = salvarPresetUsuario(trimmed, selectedItemIds);
        onRefreshPresets?.();
        onApplyScope({
          id: saved.id,
          name: saved.name,
          itemIds: saved.itemIds,
          isCustom: false,
        });
        onOpenChange(false);
        return;
      } catch (err) {
        setErrorFeedback(
          err instanceof Error ? err.message : "Erro ao salvar preset.",
        );
        return;
      }
    }

    const allPresets = [...TEMPLATE_PRESETS, ...userPresets];
    const match = encontrarPresetCorrespondente(selectedItemIds, allPresets);

    if (match) {
      onApplyScope({
        id: match.id,
        name: match.name,
        itemIds: match.itemIds,
        isCustom: !match.isBuiltIn,
      });
    } else {
      onApplyScope({
        name: "Personalizado (avulso)",
        itemIds: selectedItemIds,
        isCustom: true,
      });
    }

    onOpenChange(false);
  }

  const gruposDeItens = agruparItensPorCategoria();

  return (
    <DialogRoot open={open} onOpenChange={handleOpenChange}>
      <DialogPopup className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon name="tune" size={20} className="text-primary" />
              <DialogTitle>Configurar Escopo de Quantificação</DialogTitle>
            </div>
            <DialogClose render={
              <button
                type="button"
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Fechar modal"
              >
                <Icon name="close" size={18} />
              </button>
            } />
          </div>
          <DialogDescription>
            Escolha exatamente quais materiais deseja calcular. Se desejar,
            consulte os modelos prontos abaixo ou monte sua seleção do zero.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2">
          <TemplatePicker
            selectedItemIds={selectedItemIds}
            userPresets={userPresets}
            onSelectTemplate={handleSelectTemplate}
            onDeleteUserPreset={handleDeleteUserPreset}
          />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Itens para Quantificar ({selectedItemIds.length} selecionados)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedItemIds(SCOPE_ITEMS.map((item) => item.id))
                  }
                  className="text-xs text-primary hover:underline"
                >
                  Marcar todos
                </button>
                <span className="text-muted-foreground text-xs">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedItemIds([])}
                  className="text-xs text-muted-foreground hover:underline"
                >
                  Desmarcar todos
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {Array.from(gruposDeItens.entries()).map(([categoria, itens]) => (
                <div key={categoria} className="space-y-2">
                  <h4 className="text-xs font-semibold text-foreground/80 flex items-center gap-1.5">
                    <Icon
                      name={
                        categoria.includes("Pisos")
                          ? "grid_view"
                          : categoria.includes("Rodapé")
                            ? "straighten"
                            : "format_paint"
                      }
                      size={15}
                      className="text-muted-foreground"
                    />
                    {categoria}
                  </h4>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {itens.map((item) => (
                      <ScopeItemCard
                        key={item.id}
                        item={item}
                        checked={selectedSet.has(item.id)}
                        onToggle={handleToggleItem}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {errorFeedback && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive flex items-center gap-2"
            >
              <Icon name="error" size={16} />
              <span>{errorFeedback}</span>
            </div>
          )}

          <div className="rounded-lg border border-border/60 p-3 bg-muted/10 space-y-2">
            <div className="flex items-center gap-2">
              <input
                id={saveCheckboxId}
                type="checkbox"
                checked={saveAsPreset}
                onChange={(e) => setSaveAsPreset(e.target.checked)}
                className="size-4 rounded border-border text-primary focus:ring-primary"
              />
              <label
                htmlFor={saveCheckboxId}
                className="text-xs font-medium text-foreground cursor-pointer"
              >
                Salvar esta combinação como meu preset personalizado
              </label>
            </div>

            {saveAsPreset && (
              <div className="pt-2">
                <label
                  htmlFor={nameInputId}
                  className="block text-[11px] font-medium text-muted-foreground mb-1"
                >
                  Nome do preset:
                </label>
                <input
                  id={nameInputId}
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Ex: Meu Padrão Apartamento 60m²"
                  className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  maxLength={40}
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <DialogClose render={
            <Button variant="ghost" size="sm" type="button">
              Cancelar
            </Button>
          } />

          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => handleApply(true)}
          >
            Usar apenas desta vez
          </Button>

          <Button
            variant="default"
            size="sm"
            type="button"
            onClick={() => handleApply(false)}
          >
            {saveAsPreset ? "Salvar e Aplicar" : "Aplicar Escopo"}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </DialogRoot>
  );
}
