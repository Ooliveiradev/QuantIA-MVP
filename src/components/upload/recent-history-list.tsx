"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import type { HistoricoItem } from "@/lib/history/storage";

interface RecentHistoryListProps {
  itens: HistoricoItem[];
  onSelectHistory: (item: HistoricoItem) => void;
  onRemoveHistory: (id: string) => void;
  onClearHistory: () => void;
}

function formatarDataHora(iso: string): string {
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return "Recente";
    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
    const hora = String(d.getUTCHours()).padStart(2, "0");
    const min = String(d.getUTCMinutes()).padStart(2, "0");
    return `${dia}/${mes} ${hora}:${min}h`;
  } catch {
    return "Recente";
  }
}

export function RecentHistoryList({
  itens,
  onSelectHistory,
  onRemoveHistory,
  onClearHistory,
}: RecentHistoryListProps) {
  return (
    <section aria-label="Histórico local" className="border-t pt-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Icon name="history" size={16} className="text-muted-foreground" />
          <h2 className="text-base">Histórico neste navegador</h2>
          <span className="text-[10px] rounded-full bg-muted px-1.5 py-0.2 text-muted-foreground">
            {itens.length}
          </span>
        </div>
        <button
          type="button"
          disabled={itens.length === 0}
          onClick={onClearHistory}
          className="text-[11px] text-muted-foreground hover:text-destructive transition-colors"
          title="Limpar todos os orçamentos recentes"
        >
          Limpar
        </button>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        Resultados salvos neste dispositivo, sem sincronização com uma conta. O
        PDF original não é guardado aqui.
      </p>
      {itens.length === 0 && (
        <p className="py-3 text-sm text-muted-foreground">
          Nenhum levantamento salvo neste navegador.
        </p>
      )}

      <div className="flex flex-col divide-y divide-border/50">
        {itens.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between py-2 gap-2 text-xs"
          >
            <button
              type="button"
              onClick={() => onSelectHistory(item)}
              className="flex min-w-0 flex-1 flex-col items-start text-left hover:text-primary transition-colors"
            >
              <span className="truncate w-full font-medium text-foreground hover:text-primary">
                {item.fileName}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {item.isSample && "Demonstração fictícia • "}
                {formatarNumeroPtBr(item.areaTotalM2)} m² •{" "}
                {item.ambientesCount} ambientes •{" "}
                {formatarDataHora(item.timestamp)}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onSelectHistory(item)}
                aria-label={`Abrir ${item.fileName}`}
                className="h-6 px-2 text-[11px]"
              >
                Abrir
              </Button>
              <button
                type="button"
                onClick={() => onRemoveHistory(item.id)}
                className="p-1 text-muted-foreground hover:text-destructive transition-colors rounded"
                aria-label={`Remover ${item.fileName} do histórico`}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
