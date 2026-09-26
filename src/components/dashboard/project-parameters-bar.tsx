"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

export interface PremissasObra {
  margemPerdaPercentual: number;
  peDireitoM: number;
  modoCalculo?: "sinapi_oficial" | "compra_canteiro";
  areaAlvenariaLiquidaM2?: number;
  areaFachadaLiquidaM2?: number;
  areaRevestimentoParedeM2?: number;
  incluirSoleirasGranito?: boolean;
  incluirPeitorisGranito?: boolean;
}

interface ProjectParametersBarProps {
  premissas: PremissasObra;
  onChange: (novasPremissas: PremissasObra) => void;
  onReset: () => void;
  isCustomizado: boolean;
  margemGlobalAtiva?: boolean;
  onToggleMargemGlobal?: (ativa: boolean) => void;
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
  margemGlobalAtiva = false,
  onToggleMargemGlobal,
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
                  Premissas padrão
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {margemGlobalAtiva
                ? `Perda global: ${premissas.margemPerdaPercentual}%`
                : "Perdas padrão por material"}{" "}
              • Pé-direito: {premissas.peDireitoM.toFixed(2)}m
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
        <div className="mt-4 border-t border-border/60 pt-4 space-y-4">
          {/* Alternador de Regime Orçamentário */}
          <div className="rounded-md border border-border/70 bg-muted/30 p-3">
            <span className="block text-xs font-semibold text-foreground mb-1.5">
              Regime de Orçamento e Perdas
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...premissas,
                    modoCalculo: "sinapi_oficial",
                  })
                }
                aria-pressed={premissas.modoCalculo === "sinapi_oficial"}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors border cursor-pointer ${
                  premissas.modoCalculo === "sinapi_oficial"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                <Icon name="verified" size={14} />
                Modo Orçamento Oficial / SINAPI (Perda 0% no Takeoff)
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...premissas,
                    modoCalculo: "compra_canteiro",
                  })
                }
                aria-pressed={premissas.modoCalculo !== "sinapi_oficial"}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors border cursor-pointer ${
                  premissas.modoCalculo !== "sinapi_oficial"
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-background text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                <Icon name="shopping_cart" size={14} />
                Modo Compra / Canteiro de Obras (Perdas TCPO)
              </button>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
              {premissas.modoCalculo === "sinapi_oficial"
                ? "A medição de projeto é exibida sem acréscimo de perda. A quantidade comercial permanece disponível separadamente para compras."
                : "A quantidade ativa inclui o acréscimo comercial de cada material para planejamento de compras."}
            </p>
          </div>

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
              <label className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <input
                  type="checkbox"
                  checked={margemGlobalAtiva}
                  onChange={(event) =>
                    onToggleMargemGlobal?.(event.target.checked)
                  }
                />
                Aplicar esta margem a todos os materiais
              </label>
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
          <fieldset className="rounded-md border border-border/70 p-3">
            <legend className="px-1 text-xs font-semibold">
              Medições e acabamentos confirmados
            </legend>
            <p className="mb-3 text-xs text-muted-foreground">
              Preencha apenas áreas líquidas medidas e sistemas de material
              confirmados. Ao informar uma área, você confirma o acabamento
              descrito no campo. Deixe em branco quando faltar medida ou
              especificação.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  [
                    "areaAlvenariaLiquidaM2",
                    "Bloco cerâmico 9×19×19 e argamassa 1:2:8 (m² líquidos)",
                  ],
                  [
                    "areaFachadaLiquidaM2",
                    "Fachada chapisco, emboço hidrófugo e pintura acrílica (m² líquidos)",
                  ],
                  [
                    "areaRevestimentoParedeM2",
                    "Azulejo de parede em áreas molhadas (m² líquidos)",
                  ],
                ] as const
              ).map(([chave, rotulo]) => (
                <label key={chave} className="text-xs font-medium">
                  <span className="mb-1 block">{rotulo}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={premissas[chave] ?? ""}
                    onChange={(event) => {
                      const valor =
                        event.target.value === ""
                          ? undefined
                          : Number(event.target.value);
                      if (
                        valor === undefined ||
                        (Number.isFinite(valor) && valor > 0)
                      ) {
                        onChange({ ...premissas, [chave]: valor });
                      }
                    }}
                    className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm tabular-nums"
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={premissas.incluirSoleirasGranito ?? false}
                  onChange={(event) =>
                    onChange({
                      ...premissas,
                      incluirSoleirasGranito: event.target.checked,
                    })
                  }
                />
                Soleiras de granito especificadas
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={premissas.incluirPeitorisGranito ?? false}
                  onChange={(event) =>
                    onChange({
                      ...premissas,
                      incluirPeitorisGranito: event.target.checked,
                    })
                  }
                />
                Peitoris de granito especificados
              </label>
            </div>
          </fieldset>
          <p className="mt-3 text-xs text-muted-foreground flex items-center gap-1.5">
            <Icon name="bolt" size={14} className="text-amber-500 shrink-0" />
            Recálculo determinístico instantâneo sem necessidade de nova
            consulta de IA.
          </p>
        </div>
      )}
    </div>
  );
}
