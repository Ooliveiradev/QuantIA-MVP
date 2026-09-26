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
import { auditarCadeia } from "@/lib/auditor/auditor";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import { ExportMenu } from "@/components/dashboard/export-menu";
import type { DadosExportacao } from "@/lib/export/types";
import type { Inconsistencia } from "@/types/auditor";
import type { PremissasEstruturaisConfirmadas, ResultadoCalculo } from "@/types/calculo";
import type { ExtracaoMultiDocumento } from "@/types/multidocumento";
import type { Ambiente, Esquadria } from "@/types/extraction";
import type { ContextoTecnicoReporte } from "@/types/reporte";
import type { ScopeItemId } from "@/types/scope";

type ViewMode = "todos" | "ambientes" | "materiais";

type ResultsDashboardProps = {
  fileName: string;
  resultado: ResultadoCalculo;
  inconsistencias: Inconsistencia[];
  ambientes?: Ambiente[];
  esquadrias?: Esquadria[];
  peDireitoExtraido?: number | null;
  scopeItemIds?: readonly ScopeItemId[];
  premissasEstruturais?: PremissasEstruturaisConfirmadas;
  multiDocumento?: ExtracaoMultiDocumento;
  dataReferencia?: string;
  contextoTecnico?: Partial<ContextoTecnicoReporte>;
  onReset: () => void;
};

const PREMISSAS_PADRAO: PremissasObra = {
  margemPerdaPercentual: 8,
  peDireitoM: 2.7,
  modoCalculo: "compra_canteiro",
};

function formatarDataSegura(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "—";
  const dia = String(d.getUTCDate()).padStart(2, "0");
  const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
  const ano = d.getUTCFullYear();
  return `${dia}/${mes}/${ano}`;
}

/**
 * Layout do dashboard de resultados: visão geral, tabela de ambientes auditados
 * com edição inline, parâmetros de obra, exportação comercial (Marco 2) e quantitativos.
 */
function ResultsDashboard({
  fileName,
  resultado: resultadoInicial,
  inconsistencias: inconsistenciasIniciais,
  ambientes: ambientesIniciais = [],
  esquadrias,
  peDireitoExtraido,
  scopeItemIds,
  premissasEstruturais,
  multiDocumento,
  dataReferencia,
  contextoTecnico,
  onReset,
}: ResultsDashboardProps) {
  const [ambientes, setAmbientes] = useState<Ambiente[]>(ambientesIniciais);
  const [premissas, setPremissas] = useState<PremissasObra>(() => ({
    margemPerdaPercentual: 8,
    peDireitoM:
      typeof peDireitoExtraido === "number" && peDireitoExtraido > 0
        ? peDireitoExtraido
        : PREMISSAS_PADRAO.peDireitoM,
    modoCalculo: "compra_canteiro",
  }));
  const [isCustomizado, setIsCustomizado] = useState(false);
  const [modoVisualizacao, setModoVisualizacao] = useState<ViewMode>("todos");

  function handlePremissasChange(novas: PremissasObra) {
    setPremissas(novas);
    setIsCustomizado(true);
  }

  function handleResetPremissas() {
    setPremissas({
      margemPerdaPercentual: 8,
      peDireitoM:
        typeof peDireitoExtraido === "number" && peDireitoExtraido > 0
          ? peDireitoExtraido
          : PREMISSAS_PADRAO.peDireitoM,
      modoCalculo: "compra_canteiro",
    });
    setIsCustomizado(false);
  }

  // Recálculo determinístico em memória quando ambientes ou premissas mudam
  const { resultado, inconsistencias } = useMemo(() => {
    // Se não houver ambientes passados (fallback de compatibilidade), usa o inicial
    if (ambientes.length === 0 && ambientesIniciais.length === 0 && !isCustomizado) {
      return {
        resultado: resultadoInicial,
        inconsistencias: inconsistenciasIniciais,
      };
    }

    const margemPerdaGlobal = isCustomizado
      ? premissas.margemPerdaPercentual / 100
      : undefined;

    const listaEsquadrias =
      esquadrias ??
      (contextoTecnico?.extracaoJson?.esquadrias as Esquadria[] | undefined);

    const novoResultado = calcularQuantitativos(ambientes, {
      scopeItemIds,
      margemPerdaGlobal,
      peDireitoM: premissas.peDireitoM,
      esquadrias: listaEsquadrias,
      modoCalculo: premissas.modoCalculo,
      premissasEstruturais,
      multiDocumento,
      filtroResolucao: { dataReferencia },
    });

    const novasInconsistencias = auditarCadeia({
      ambientes,
      resultado: novoResultado,
    });

    return {
      resultado: novoResultado,
      inconsistencias: novasInconsistencias,
    };
  }, [
    ambientes,
    ambientesIniciais.length,
    contextoTecnico?.extracaoJson?.esquadrias,
    esquadrias,
    inconsistenciasIniciais,
    isCustomizado,
    premissas,
    resultadoInicial,
    scopeItemIds,
    premissasEstruturais,
    multiDocumento,
    dataReferencia,
  ]);

  const dadosExportacao: DadosExportacao = useMemo(
    () => ({
      fileName,
      dataProcessamento: contextoTecnico?.timestamp,
      modeloIa: contextoTecnico?.geminiModel ?? undefined,
      versaoPrompt: contextoTecnico?.promptVersion ?? undefined,
      premissas,
      resultado,
      ambientes,
      inconsistencias,
    }),
    [
      ambientes,
      contextoTecnico?.geminiModel,
      contextoTecnico?.timestamp,
      contextoTecnico?.promptVersion,
      fileName,
      inconsistencias,
      premissas,
      resultado,
    ],
  );

  return (
    <div className="flex w-full flex-col gap-6">
      {/* Cabeçalho Executivo de Impressão (visível apenas na impressão/PDF) */}
      <div className="hidden print:block border-b-2 border-primary pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              QUANTIA — Relatório Executivo de Quantitativos
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Extração arquitetônica e quantificação determinística de materiais
            </p>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">
              Prancha: {fileName.replace(/\.pdf$/i, "")}
            </p>
            <p>Emissão: {formatarDataSegura(contextoTecnico?.timestamp)}</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-xs border-t border-border pt-2 text-muted-foreground">
          <div>
            <span className="font-semibold text-foreground">Área Bruta:</span>{" "}
            {resultado.areaTotalM2.toFixed(2)} m²
          </div>
          <div>
            <span className="font-semibold text-foreground">Área c/ Perda:</span>{" "}
            {resultado.areaComPerdaM2.toFixed(2)} m²
          </div>
          <div>
            <span className="font-semibold text-foreground">Perda Global:</span>{" "}
            {premissas.margemPerdaPercentual}%
          </div>
          <div>
            <span className="font-semibold text-foreground">Pé-direito:</span>{" "}
            {premissas.peDireitoM} m
          </div>
        </div>
      </div>

      {/* Barra de título do arquivo (oculta na impressão) */}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center print:hidden">
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <Icon name="task_alt" size={18} className="shrink-0 text-foreground" />
          <span className="truncate text-foreground font-medium">{fileName}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            processado com sucesso
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ExportMenu dados={dadosExportacao} />
          <Button variant="outline" size="sm" onClick={onReset}>
            <Icon name="upload_file" size={16} className="mr-1.5" />
            Enviar outro arquivo
          </Button>
        </div>
      </div>

      {/* Premissas de obra configuráveis (oculta na impressão) */}
      <div className="print:hidden">
        <ProjectParametersBar
          premissas={premissas}
          onChange={handlePremissasChange}
          onReset={handleResetPremissas}
          isCustomizado={isCustomizado}
          peDireitoExtraido={peDireitoExtraido}
        />
      </div>

      {/* Alertas do auditor */}
      <AuditorWarning inconsistencias={inconsistencias} />

      {/* Card de visão geral */}
      <OverviewCard areaTotalM2={resultado.areaTotalM2} />

      {/* Seletor de Modo de Exibição (oculto na impressão) */}
      <div className="flex items-center justify-between border-b border-border/80 pb-2 print:hidden">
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

      {/* Seção 1: Ambientes Extraídos & Edição Inline */}
      {(modoVisualizacao === "todos" || modoVisualizacao === "ambientes") && (
        <Card className="print:border-none print:shadow-none">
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

      {/* Seção 2: Quantitativo de Materiais com Confiança */}
      {(modoVisualizacao === "todos" || modoVisualizacao === "materiais") && (
        <Card className="print:border-none print:shadow-none">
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
