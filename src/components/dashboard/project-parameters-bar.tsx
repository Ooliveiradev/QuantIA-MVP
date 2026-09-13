"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export interface PremissasObra {
  margemPerdaPercentual: number;
  peDireitoM: number;
}

interface ProjectParametersBarProps {
  premissas: PremissasObra;
  onChange: (novasPremissas: PremissasObra) => void;
  onReset: () => void;
  isCustomizado: boolean;
  peDireitoExtraido?: number | null;
}

/**
 * Barra interativa de premissas de obra (Issue #132 e #96).
 * Permite ao orçamentista customizar margem de perda e pé-direito,
 * disparando recálculo determinístico instantâneo em memória.
 */
export function ProjectParametersBar({
  premissas,
  onChange,
  onReset,
  isCustomizado,
  peDireitoExtraido,
}: ProjectParametersBarProps) {
  const [expandido, setExpandido] = useState(false);

  return (
    <div className="rounded-lg border border-border/80 bg-card p-4 shadow-sm transition-colors">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Icon name="tune" size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                Premissas de Obra
              </span>
              {isCustomizado ? (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                  Personalizado
                </span>
              ) : peDireitoExtraido ? (
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Pé-direito extraído ({peDireitoExtraido.toFixed(2)}m)
                </span>
              ) : (
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                  Padrão SINAPI
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Perda global: {premissas.margemPerdaPercentual}% • Pé-direito:{" "}
              {premissas.peDireitoM.toFixed(2)}m
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isCustomizado && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-8 text-xs text-muted-foreground hover:text-foreground"
            >
              <Icon name="restart_alt" size={16} className="mr-1" />
              Restaurar padrões
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandido(!expandido)}
            className="h-8 text-xs"
            aria-expanded={expandido}
          >
            <Icon
              name={expandido ? "expand_less" : "tune"}
              size={16}
              className="mr-1"
            />
            {expandido ? "Ocultar premissas" : "Ajustar premissas"}
          </Button>
        </div>
      </div>

      {expandido && (
        <div className="mt-4 border-t border-border/60 pt-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="input-margem-perda"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Margem de Perda Global (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="input-margem-perda"
                  type="number"
                  min="0"
                  max="40"
                  step="0.5"
                  value={premissas.margemPerdaPercentual}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) return;
                    const val = Number(raw);
                    if (Number.isFinite(val) && val >= 0 && val <= 50) {
                      onChange({
                        ...premissas,
                        margemPerdaPercentual: val,
                      });
                    }
                  }}
                  className="w-24 rounded-md border border-input bg-background px-3 py-1.5 text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <span className="text-xs text-muted-foreground">
                  (Padrão: 8% para revestimentos cerâmicos)
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="input-pe-direito"
                className="block text-xs font-medium text-foreground mb-1"
              >
                Pé-Direito Padrão (h em metros)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="input-pe-direito"
                  type="number"
                  min="2.0"
                  max="6.0"
                  step="0.05"
                  value={premissas.peDireitoM}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (!raw) return;
                    const val = Number(raw);
                    if (Number.isFinite(val) && val >= 1.5 && val <= 10) {
                      onChange({
                        ...premissas,
                        peDireitoM: val,
                      });
                    }
                  }}
                  className="w-24 rounded-md border border-input bg-background px-3 py-1.5 text-sm tabular-nums text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
                <span className="text-xs text-muted-foreground">
                  (Padrão: 2.70m para corte residencial)
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
            <Icon name="bolt" size={14} className="text-amber-500 shrink-0" />
            Recálculo determinístico instantâneo sem necessidade de nova consulta de IA.
          </p>
        </div>
      )}
    </div>
  );
}
