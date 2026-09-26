"use client";

import { useState, useSyncExternalStore } from "react";

import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { Dropzone } from "@/components/upload/dropzone";
import { MultiFileDropzone } from "@/components/upload/multi-file-dropzone";
import { ScopeIndicator } from "@/components/upload/scope/scope-indicator";
import { ScopeModal } from "@/components/upload/scope/scope-modal";
import { SampleProjectsBanner } from "@/components/upload/sample-projects-banner";
import { RecentHistoryList } from "@/components/upload/recent-history-list";
import { UploadError } from "@/components/upload/upload-error";
import { UploadStageIndicator } from "@/components/upload/upload-stage-indicator";
import { useFileUpload } from "@/hooks/use-file-upload";
import { Icon } from "@/components/ui/icon";
import { DEFAULT_PRESET, TEMPLATE_PRESETS } from "@/lib/scope/presets";
import {
  carregarPresetsUsuario,
  getPresetsSnapshot,
  getServerPresetsSnapshot,
  obterEscopoAtivoIdSalvo,
  salvarEscopoAtivoId,
  subscribeToPresets,
} from "@/lib/scope/storage";
import {
  getHistoricoSnapshot,
  getServerHistoricoSnapshot,
  limparHistorico,
  removerDoHistorico,
  subscribeToHistorico,
} from "@/lib/history/storage";
import type { ActiveScope, ScopeItemId } from "@/types/scope";
import type { PremissasEstruturaisConfirmadas } from "@/types/calculo";

function getInitialActiveScope(): ActiveScope {
  const savedId = obterEscopoAtivoIdSalvo();
  if (savedId) {
    const all = [...TEMPLATE_PRESETS, ...carregarPresetsUsuario()];
    const match = all.find((p) => p.id === savedId);
    if (match) {
      return {
        id: match.id,
        name: match.name,
        itemIds: match.itemIds,
        isCustom: !match.isBuiltIn,
      };
    }
  }
  return {
    id: DEFAULT_PRESET.id,
    name: DEFAULT_PRESET.name,
    itemIds: DEFAULT_PRESET.itemIds,
    isCustom: false,
  };
}

function StructuralAssumptionsFields({
  estimarEstrutura, setEstimarEstrutura, confirmarLaje, setConfirmarLaje,
  areaLaje, setAreaLaje, areaLajeInvalida,
}: {
  estimarEstrutura: boolean;
  setEstimarEstrutura: (value: boolean) => void;
  confirmarLaje: boolean;
  setConfirmarLaje: (value: boolean) => void;
  areaLaje: string;
  setAreaLaje: (value: string) => void;
  areaLajeInvalida: boolean;
}) {
  return (
    <fieldset className="mb-3 space-y-3 rounded-lg border border-border bg-card p-4 text-sm">
      <legend className="px-1 font-semibold">Premissas estruturais</legend>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={estimarEstrutura}
          onChange={(event) => setEstimarEstrutura(event.target.checked)} className="mt-1" />
        <span>Confirmo a estimativa preliminar de vigas, pilares, aço e fôrmas a partir das áreas dos ambientes. Ambientes sem pavimento identificado serão tratados como um único pavimento.</span>
      </label>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={confirmarLaje}
          onChange={(event) => setConfirmarLaje(event.target.checked)} className="mt-1" />
        <span>Confirmo que o projeto usa laje treliçada e informarei sua área.</span>
      </label>
      {confirmarLaje && (
        <div>
          <label htmlFor="area-laje-confirmada" className="mb-1 block">Área total confirmada da laje (m²)</label>
          <input id="area-laje-confirmada" type="number" min="0.01" step="0.01"
            value={areaLaje} onChange={(event) => setAreaLaje(event.target.value)}
            aria-invalid={areaLajeInvalida}
            aria-describedby={areaLajeInvalida ? "erro-area-laje" : undefined}
            className="w-full rounded-md border border-input bg-background px-3 py-2" />
          {areaLajeInvalida && <p id="erro-area-laje" className="mt-1 text-xs text-destructive">Informe uma área positiva antes de processar.</p>}
        </div>
      )}
      <p className="text-xs text-muted-foreground">São hipóteses de orçamento com baixa confiança; a conferência do projeto estrutural continua necessária.</p>
    </fieldset>
  );
}

type UploadSuccessState = Extract<ReturnType<typeof useFileUpload>["state"], { stage: "success" }>;

function UploadedResults({
  state, scopeItemIds, onReset,
}: {
  state: UploadSuccessState;
  scopeItemIds: readonly ScopeItemId[];
  onReset: () => void;
}) {
  return <ResultsDashboard
    fileName={state.fileName}
    resultado={state.resultado}
    inconsistencias={state.inconsistencias}
    ambientes={state.extractionData?.ambientes}
    esquadrias={state.extractionData?.esquadrias}
    peDireitoExtraido={state.extractionData?.pe_direito_m}
    scopeItemIds={scopeItemIds}
    premissasEstruturais={state.premissasEstruturais}
    multiDocumento={state.multiDocumento}
    dataReferencia={state.dataReferencia}
    contextoTecnico={{
      projetoId: state.extractionData?.projeto ?? state.fileName,
      promptVersion: state.promptVersion ?? "v3",
      geminiModel: state.modelo ?? "gemini-flash-lite-latest",
      extracaoJson: (state.extractionData as unknown as Record<string, unknown>) ?? null,
      resultadoCalculo: (state.resultado as unknown as Record<string, unknown>) ?? null,
      inconsistencias: state.inconsistencias,
    }}
    onReset={onReset}
  />;
}

function prepararPremissasEstruturais(
  estruturaNoEscopo: boolean,
  estimarEstrutura: boolean,
  confirmarLaje: boolean,
  areaLaje: string,
): { premissas: PremissasEstruturaisConfirmadas; areaLajeInvalida: boolean } {
  const areaLajeNumero = Number(areaLaje);
  const areaLajeInvalida = estruturaNoEscopo && confirmarLaje &&
    (!areaLaje.trim() || !Number.isFinite(areaLajeNumero) || areaLajeNumero <= 0);
  return {
    premissas: {
      estimativaEstrutura: estruturaNoEscopo && estimarEstrutura,
      areaLajeTrelicadaM2: estruturaNoEscopo && confirmarLaje && !areaLajeInvalida
        ? areaLajeNumero
        : undefined,
    },
    areaLajeInvalida,
  };
}

function UploadCard() {
  const {
    state,
    selectedFileName,
    selectFile,
    processMultiFiles,
    loadSampleProject,
    loadHistoryProject,
    reset,
  } = useFileUpload();

  const userPresets = useSyncExternalStore(
    subscribeToPresets,
    getPresetsSnapshot,
    getServerPresetsSnapshot,
  );

  const historico = useSyncExternalStore(
    subscribeToHistorico,
    getHistoricoSnapshot,
    getServerHistoricoSnapshot,
  );

  const [activeScope, setActiveScope] = useState<ActiveScope>(getInitialActiveScope);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modoUpload, setModoUpload] = useState<"unico" | "multi">("unico");
  const [estimarEstrutura, setEstimarEstrutura] = useState(false);
  const [confirmarLaje, setConfirmarLaje] = useState(false);
  const [areaLaje, setAreaLaje] = useState("");
  const estruturaNoEscopo = activeScope.itemIds.includes("estrutura");
  const { premissas: premissasEstruturais, areaLajeInvalida } =
    prepararPremissasEstruturais(estruturaNoEscopo, estimarEstrutura, confirmarLaje, areaLaje);

  function handleApplyScope(newScope: ActiveScope) {
    setActiveScope(newScope);
    if (newScope.id) {
      salvarEscopoAtivoId(newScope.id);
    }
  }

  if (state.stage === "success") {
    return <UploadedResults state={state} scopeItemIds={activeScope.itemIds} onReset={reset} />;
  }

  if (state.stage === "error") {
    return (
      <div className="mx-auto w-full max-w-lg">
        <UploadError message={state.message} onRetry={reset} />
      </div>
    );
  }

  if (
    state.stage === "uploading" ||
    state.stage === "analyzing" ||
    state.stage === "calculating"
  ) {
    return (
      <div className="mx-auto w-full max-w-lg">
        <UploadStageIndicator stage={state.stage} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-lg">
      <ScopeIndicator
        activeScope={activeScope}
        onOpenModal={() => setIsModalOpen(true)}
      />

      {/* Seletor de Modo: Prancha Única vs Multi-Documento */}
      <div className="flex items-center justify-center p-1 mb-3 rounded-lg bg-muted border border-border">
        <button
          type="button"
          onClick={() => setModoUpload("unico")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
            modoUpload === "unico"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon name="description" className="text-sm" />
          Prancha Única (Arquitetura)
        </button>
        <button
          type="button"
          onClick={() => setModoUpload("multi")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
            modoUpload === "multi"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon name="layers" className="text-sm" />
          Multi-Documento (Complementares)
        </button>
      </div>

      {estruturaNoEscopo && <StructuralAssumptionsFields
        estimarEstrutura={estimarEstrutura}
        setEstimarEstrutura={setEstimarEstrutura}
        confirmarLaje={confirmarLaje}
        setConfirmarLaje={setConfirmarLaje}
        areaLaje={areaLaje}
        setAreaLaje={setAreaLaje}
        areaLajeInvalida={areaLajeInvalida}
      />}

      {modoUpload === "unico" ? (
        <Dropzone
          onFileSelected={(file) => selectFile(file, activeScope.itemIds, premissasEstruturais)}
          selectedFileName={selectedFileName}
          disabled={areaLajeInvalida}
        />
      ) : (
        <MultiFileDropzone
          onProcessFiles={(arquivos, dataReferencia) =>
            processMultiFiles(arquivos, dataReferencia, activeScope.itemIds, premissasEstruturais)
          }
          disabled={areaLajeInvalida}
        />
      )}
      <SampleProjectsBanner
        onSelectSample={(sample) =>
          loadSampleProject(sample, activeScope.itemIds)
        }
      />
      <RecentHistoryList
        itens={historico}
        onSelectHistory={(item) => loadHistoryProject(item)}
        onRemoveHistory={(id) => removerDoHistorico(id)}
        onClearHistory={() => limparHistorico()}
      />
      <ScopeModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        activeScope={activeScope}
        userPresets={userPresets}
        onApplyScope={handleApplyScope}
      />
    </div>
  );
}

export { UploadCard };
