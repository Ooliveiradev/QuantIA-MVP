"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { AuditorWarning } from "@/components/dashboard/auditor-warning";
import { AmbientesTable } from "@/components/dashboard/ambientes-table";
import { MaterialsTable } from "@/components/dashboard/materials-table";
import { OverviewCard } from "@/components/dashboard/overview-card";
import {
  ProjectParametersBar,
  type PremissasObra,
} from "@/components/dashboard/project-parameters-bar";
import { auditarAmbientes } from "@/lib/auditor/auditor";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import type { Inconsistencia } from "@/types/auditor";
import type { ResultadoCalculo } from "@/types/calculo";
import type { Ambiente } from "@/types/extraction";
import type { ContextoTecnicoReporte } from "@/types/reporte";
import type { ScopeItemId } from "@/types/scope";

type ViewMode = "todos" | "ambientes" | "materiais";

type ResultsDashboardProps = {
  fileName: string;
  resultado: ResultadoCalculo;
  inconsistencias: Inconsistencia[];
  ambientes?: Ambiente[];
  scopeItemIds?: readonly ScopeItemId[];
  contextoTecnico?: Partial<ContextoTecnicoReporte>;
  onReset: () => void;
};

const PREMISSAS_PADRAO: PremissasObra = {
  margemPerdaPercentual: 8,
  peDireitoM: 2.7,
};

/**
 * Layout do dashboard de resultados: visão geral, tabela de ambientes auditados
 * com edição inline, parâmetros de obra e tabela quantitativa de materiais (Marco 1).
 */
function ResultsDashboard({
  fileName,
  resultado: resultadoInicial,
  inconsistencias: inconsistenciasIniciais,
  ambientes: ambientesIniciais = [],
  scopeItemIds,
  onReset,
}: ResultsDashboardProps) {
  const [ambientes, setAmbientes] = useState<Ambiente[]>(ambientesIniciais);
  const [premissas, setPremissas] = useState<PremissasObra>(PREMISSAS_PADRAO);
  const [isCustomizado, setIsCustomizado] = useState(false);
  const [modoVisualizacao, setModoVisualizacao] = useState<ViewMode>("todos");

  function handlePremissasChange(novas: PremissasObra) {
    setPremissas(novas);
    setIsCustomizado(true);
  }

  function handleResetPremissas() {
    setPremissas(PREMISSAS_PADRAO);
    setIsCustomizado(false);
  }

  // Recálculo determinístico em memória quando ambientes ou premissas mudam
  const { resultado, inconsistencias } = useMemo(() => {
    // Se não houver ambientes passados (fallback de compatibilidade), usa o inicial
    if (ambientes.length === 0 && ambientesIniciais.length === 0) {
      return {
        resultado: resultadoInicial,
        inconsistencias: inconsistenciasIniciais,
      };
    }

    const margemPerdaGlobal = isCustomizado
      ? premissas.margemPerdaPercentual / 100
      : undefined;

    const novoResultado = calcularQuantitativos(ambientes, {
      scopeItemIds,
      margemPerdaGlobal,
      peDireitoM: premissas.peDireitoM,
    });

    const novasInconsistencias = auditarAmbientes(ambientes);

    return {
      resultado: novoResultado,
      inconsistencias: novasInconsistencias,
    };
  }, [
    ambientes,
    ambientesIniciais.length,
    inconsistenciasIniciais,
    isCustomizado,
    premissas,
    resultadoInicial,
    scopeItemIds,
  ]);

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Barra de título do arquivo */}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <Icon name="task_alt" size={18} className="shrink-0 text-foreground" />
          <span className="truncate text-foreground font-medium">{fileName}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            processado com sucesso
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={onReset}>
          <Icon name="upload_file" size={16} className="mr-1.5" />
          Enviar outro arquivo
        </Button>
      </div>

      {/* Premissas de obra configuráveis (Issue #132) */}
      <ProjectParametersBar
        premissas={premissas}
        onChange={handlePremissasChange}
        onReset={handleResetPremissas}
        isCustomizado={isCustomizado}
      />

      {/* Alertas do auditor */}
      <AuditorWarning inconsistencias={inconsistencias} />

      {/* Card de visão geral */}
      <OverviewCard areaTotalM2={resultado.areaTotalM2} />

      {/* Seletor de Modo de Exibição */}
      <div className="flex items-center justify-between border-b border-border/80 pb-2">
        <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1">
          <button
            type="button"
            onClick={() => setModoVisualizacao("todos")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "todos"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="view_agenda" size={16} />
            Visão Completa
          </button>
          <button
            type="button"
            onClick={() => setModoVisualizacao("ambientes")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "ambientes"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="room_preferences" size={16} />
            Ambientes ({ambientes.length})
          </button>
          <button
            type="button"
            onClick={() => setModoVisualizacao("materiais")}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              modoVisualizacao === "materiais"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon name="inventory_2" size={16} />
            Materiais ({resultado.itens.length})
          </button>
        </div>
      </div>

      {/* Seção 1: Ambientes Extraídos & Edição Inline (RF-05 e RF-14) */}
      {(modoVisualizacao === "todos" || modoVisualizacao === "ambientes") && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Icon name="room_preferences" size={20} className="text-primary" />
                  Ambientes Auditados na Prancha
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Revise os nomes, áreas e acabamentos extraídos. Qualquer ajuste
                  recalcula os materiais instantaneamente.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AmbientesTable
              ambientes={ambientes}
              onChange={setAmbientes}
            />
          </CardContent>
        </Card>
      )}

      {/* Seção 2: Quantitativo de Materiais com Confiança (RF-13 e Issue #83) */}
      {(modoVisualizacao === "todos" || modoVisualizacao === "materiais") && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Icon name="inventory_2" size={20} className="text-primary" />
              <span>Quantitativo de materiais</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <MaterialsTable itens={resultado.itens} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export { ResultsDashboard };
