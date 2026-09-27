"use client";

import { useMemo, useState } from "react";
import {
  ResultsHeader,
  type OrigemResultado,
} from "@/components/dashboard/results-header";
import {
  ResultsDetails,
  type ViewMode,
} from "@/components/dashboard/results-details";
import { AuditorWarning } from "@/components/dashboard/auditor-warning";
import { OverviewCard } from "@/components/dashboard/overview-card";
import {
  ProjectParametersBar,
  type PremissasObra,
} from "@/components/dashboard/project-parameters-bar";
import { auditarCadeia } from "@/lib/auditor/auditor";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import { auditarMedicoesConfirmadas } from "@/lib/auditor/medicoes";
import { ResultsPrintHeader } from "@/components/dashboard/results-print-header";
import type { DadosExportacao } from "@/lib/export/types";
import type { Inconsistencia } from "@/types/auditor";
import type {
  PremissasEstruturaisConfirmadas,
  ResultadoCalculo,
} from "@/types/calculo";
import type { ExtracaoMultiDocumento } from "@/types/multidocumento";
import type { Ambiente, Esquadria } from "@/types/extraction";
import type { ContextoTecnicoReporte } from "@/types/reporte";
import type { ScopeItemId } from "@/types/scope";

type ResultsDashboardProps = {
  fileName: string;
  projectName?: string;
  origem?: OrigemResultado;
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

/**
 * Layout do dashboard de resultados: visão geral, tabela de ambientes auditados
 * com edição inline, parâmetros de obra, exportação comercial (Marco 2) e quantitativos.
 */
function ResultsDashboard({
  fileName,
  projectName = fileName,
  origem = "pdf",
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
  const [margemGlobalAtiva, setMargemGlobalAtiva] = useState(false);
  const [modoVisualizacao, setModoVisualizacao] = useState<ViewMode>("todos");
  const [premissasAbertas, setPremissasAbertas] = useState(false);
  const [ambientesEditados, setAmbientesEditados] = useState(false);

  function handleReview(inconsistencia: Inconsistencia) {
    const destino =
      inconsistencia.tipo === "MEDICAO_AUSENTE"
        ? "revisao-premissas"
        : inconsistencia.tipo === "CONFIANCA_BAIXA"
          ? "revisao-materiais"
          : "revisao-ambientes";
    setModoVisualizacao("todos");
    if (destino === "revisao-premissas") setPremissasAbertas(true);
    requestAnimationFrame(() => document.getElementById(destino)?.focus());
  }

  function handlePremissasChange(novas: PremissasObra) {
    if (novas.margemPerdaPercentual !== premissas.margemPerdaPercentual) {
      setMargemGlobalAtiva(true);
    }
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
    setMargemGlobalAtiva(false);
  }

  // Recálculo determinístico em memória quando ambientes ou premissas mudam
  const { resultado, inconsistencias } = useMemo(() => {
    const historicoSemEdicao =
      (origem === "historico" || origem === "amostra-historico") &&
      !ambientesEditados &&
      !isCustomizado;
    // Se não houver ambientes passados (fallback de compatibilidade), usa o inicial
    if (
      historicoSemEdicao ||
      (ambientes.length === 0 &&
        ambientesIniciais.length === 0 &&
        !isCustomizado)
    ) {
      return {
        resultado: resultadoInicial,
        inconsistencias: inconsistenciasIniciais,
      };
    }

    const margemPerdaGlobal = margemGlobalAtiva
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
      areaAlvenariaLiquidaM2: premissas.areaAlvenariaLiquidaM2,
      areaFachadaLiquidaM2: premissas.areaFachadaLiquidaM2,
      areaRevestimentoParedeM2: premissas.areaRevestimentoParedeM2,
      incluirSoleirasGranito: premissas.incluirSoleirasGranito,
      incluirPeitorisGranito: premissas.incluirPeitorisGranito,
    });

    const novasInconsistencias = auditarCadeia({
      ambientes,
      resultado: novoResultado,
      divergencias: multiDocumento?.divergencias,
    });
    novasInconsistencias.push(
      ...auditarMedicoesConfirmadas(ambientes, { ...premissas, scopeItemIds }),
    );

    return {
      resultado: novoResultado,
      inconsistencias: novasInconsistencias,
    };
  }, [
    origem,
    ambientesEditados,
    ambientes,
    ambientesIniciais.length,
    contextoTecnico?.extracaoJson?.esquadrias,
    esquadrias,
    inconsistenciasIniciais,
    isCustomizado,
    margemGlobalAtiva,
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
      margemGlobalAtiva,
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
      margemGlobalAtiva,
      premissas,
      resultado,
    ],
  );

  return (
    <div className="flex min-w-0 w-full flex-col gap-6">
      <ResultsPrintHeader
        fileName={fileName}
        timestamp={contextoTecnico?.timestamp}
        resultado={resultado}
        premissas={premissas}
        margemGlobalAtiva={margemGlobalAtiva}
      />
      <ResultsHeader
        fileName={fileName}
        projectName={projectName}
        origem={origem}
        dados={dadosExportacao}
        onReset={onReset}
      />

      <OverviewCard
        areaTotalM2={resultado.areaTotalM2}
        ambientesCount={ambientes.length}
        materiaisCount={resultado.itens.length}
        alertasCount={inconsistencias.length}
      />
      <p className="text-sm text-muted-foreground">
        {inconsistencias.length > 0
          ? "Próximo passo: confira os pontos de atenção e as premissas antes de exportar."
          : "Próximo passo: confira os dados e as premissas antes de exportar. A ausência de alertas não substitui a revisão técnica."}
      </p>
      <AuditorWarning
        inconsistencias={inconsistencias}
        onReview={handleReview}
      />

      {/* Premissas de obra configuráveis (oculta na impressão) */}
      <section
        id="revisao-premissas"
        tabIndex={-1}
        aria-label="Revisão de premissas"
        className="scroll-mt-4 print:hidden"
      >
        <ProjectParametersBar
          premissas={premissas}
          onChange={handlePremissasChange}
          onReset={handleResetPremissas}
          isCustomizado={isCustomizado}
          margemGlobalAtiva={margemGlobalAtiva}
          onToggleMargemGlobal={(ativa) => {
            setMargemGlobalAtiva(ativa);
            setIsCustomizado(true);
          }}
          peDireitoExtraido={peDireitoExtraido}
          expandido={premissasAbertas}
          onExpandedChange={setPremissasAbertas}
        />
      </section>
      <ResultsDetails
        ambientes={ambientes}
        resultado={resultado}
        modoVisualizacao={modoVisualizacao}
        ambientesEditados={ambientesEditados}
        onViewChange={setModoVisualizacao}
        onAmbientesChange={(novos) => {
          setAmbientes(novos);
          setAmbientesEditados(true);
        }}
      />
    </div>
  );
}

export { ResultsDashboard };
