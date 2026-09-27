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
  estimarEstrutura,
  setEstimarEstrutura,
  confirmarLaje,
  setConfirmarLaje,
  areaLaje,
  setAreaLaje,
  areaLajeInvalida,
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
        <input
          type="checkbox"
          checked={estimarEstrutura}
          onChange={(event) => setEstimarEstrutura(event.target.checked)}
          className="mt-1"
        />
        <span>
          Confirmo a estimativa preliminar de vigas, pilares, aço e fôrmas a
          partir das áreas dos ambientes. Ambientes sem pavimento identificado
          serão tratados como um único pavimento.
        </span>
      </label>
      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={confirmarLaje}
          onChange={(event) => setConfirmarLaje(event.target.checked)}
          className="mt-1"
        />
        <span>
          Confirmo que o projeto usa laje treliçada e informarei sua área.
        </span>
      </label>
      {confirmarLaje && (
        <div>
          <label htmlFor="area-laje-confirmada" className="mb-1 block">
            Área total confirmada da laje (m²)
          </label>
          <input
            id="area-laje-confirmada"
            type="number"
            min="0.01"
            step="0.01"
            value={areaLaje}
            onChange={(event) => setAreaLaje(event.target.value)}
            aria-invalid={areaLajeInvalida}
            aria-describedby={areaLajeInvalida ? "erro-area-laje" : undefined}
            className="w-full rounded-md border border-input bg-background px-3 py-2"
          />
          {areaLajeInvalida && (
            <p id="erro-area-laje" className="mt-1 text-xs text-destructive">
              Informe uma área positiva antes de processar.
            </p>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        São hipóteses de orçamento com baixa confiança; a conferência do projeto
        estrutural continua necessária.
      </p>
    </fieldset>
  );
}

type UploadSuccessState = Extract<
  ReturnType<typeof useFileUpload>["state"],
  { stage: "success" }
>;

function UploadedResults({
  state,
  scopeItemIds,
  onReset,
  origem,
}: {
  state: UploadSuccessState;
  scopeItemIds: readonly ScopeItemId[];
  onReset: () => void;
  origem: "pdf" | "amostra" | "historico" | "amostra-historico";
}) {
  return (
    <ResultsDashboard
      fileName={state.fileName}
      projectName={state.extractionData?.projeto ?? state.fileName}
      origem={origem}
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
        extracaoJson:
          (state.extractionData as unknown as Record<string, unknown>) ?? null,
        resultadoCalculo:
          (state.resultado as unknown as Record<string, unknown>) ?? null,
        inconsistencias: state.inconsistencias,
      }}
      onReset={onReset}
    />
  );
}

function prepararPremissasEstruturais(
  estruturaNoEscopo: boolean,
  estimarEstrutura: boolean,
  confirmarLaje: boolean,
  areaLaje: string,
): { premissas: PremissasEstruturaisConfirmadas; areaLajeInvalida: boolean } {
  const areaLajeNumero = Number(areaLaje);
  const areaLajeInvalida =
    estruturaNoEscopo &&
    confirmarLaje &&
    (!areaLaje.trim() ||
      !Number.isFinite(areaLajeNumero) ||
      areaLajeNumero <= 0);
  return {
    premissas: {
      estimativaEstrutura: estruturaNoEscopo && estimarEstrutura,
      areaLajeTrelicadaM2:
        estruturaNoEscopo && confirmarLaje && !areaLajeInvalida
          ? areaLajeNumero
          : undefined,
    },
    areaLajeInvalida,
  };
}

function UploadWorkspace() {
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

  const [activeScope, setActiveScope] = useState<ActiveScope>(
    getInitialActiveScope,
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modoUpload, setModoUpload] = useState<"unico" | "multi">("unico");
  const [origem, setOrigem] = useState<
    "pdf" | "amostra" | "historico" | "amostra-historico"
  >("pdf");
  const [estimarEstrutura, setEstimarEstrutura] = useState(false);
  const [confirmarLaje, setConfirmarLaje] = useState(false);
  const [areaLaje, setAreaLaje] = useState("");
  const estruturaNoEscopo = activeScope.itemIds.includes("estrutura");
  const { premissas: premissasEstruturais, areaLajeInvalida } =
    prepararPremissasEstruturais(
      estruturaNoEscopo,
      estimarEstrutura,
      confirmarLaje,
      areaLaje,
    );

  function handleApplyScope(newScope: ActiveScope) {
    setActiveScope(newScope);
    if (newScope.id) {
      salvarEscopoAtivoId(newScope.id);
    }
  }

  if (state.stage === "success") {
    return (
      <UploadedResults
        state={state}
        scopeItemIds={activeScope.itemIds}
        origem={origem}
        onReset={reset}
      />
    );
  }

  const processing =
    state.stage === "uploading" ||
    state.stage === "analyzing" ||
    state.stage === "calculating";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Novo levantamento</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Comece com uma planta arquitetônica legível, com nomes e áreas dos
          ambientes. Cortes, quadros de esquadrias e memoriais ajudam a conferir
          medidas e acabamentos.
        </p>
      </div>
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-label="Documentos e escopo" className="min-w-0 space-y-4">
          <h2 className="text-base font-semibold">1. Defina o escopo</h2>
          <ScopeIndicator
            activeScope={activeScope}
            onOpenModal={() => setIsModalOpen(true)}
            disabled={processing}
          />
          <p className="text-xs text-muted-foreground">
            Selecionar um serviço não preenche dados ausentes. O levantamento
            depende das informações disponíveis nos documentos.
          </p>

          {processing && (
            <div className="space-y-2">
              <p className="break-all text-sm">{selectedFileName}</p>
              <UploadStageIndicator stage={state.stage} />
            </div>
          )}
          {state.stage === "error" && (
            <UploadError message={state.message} onRetry={reset} />
          )}
          <div hidden={state.stage !== "idle"} className="space-y-4">
            <h2 className="text-base font-semibold">2. Envie os documentos</h2>

            {/* Seletor de Modo: Prancha Única vs Multi-Documento */}
            <div
              role="group"
              aria-label="Modo de envio"
              className="grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1"
            >
              <button
                type="button"
                aria-pressed={modoUpload === "unico"}
                onClick={() => setModoUpload("unico")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                  modoUpload === "unico"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon name="description" className="text-sm" />
                PDF único
              </button>
              <button
                type="button"
                aria-pressed={modoUpload === "multi"}
                onClick={() => setModoUpload("multi")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                  modoUpload === "multi"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon name="layers" className="text-sm" />
                Múltiplos PDFs
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {modoUpload === "unico"
                ? "PDF de arquitetura, até 10 MB. A análise começa ao selecionar o arquivo."
                : "Experimental: confirme a disciplina de cada prancha. Até 10 MB por PDF; a requisição completa tem limite de 10,5 MB, incluindo os dados de envio."}
            </p>

            {estruturaNoEscopo && (
              <StructuralAssumptionsFields
                estimarEstrutura={estimarEstrutura}
                setEstimarEstrutura={setEstimarEstrutura}
                confirmarLaje={confirmarLaje}
                setConfirmarLaje={setConfirmarLaje}
                areaLaje={areaLaje}
                setAreaLaje={setAreaLaje}
                areaLajeInvalida={areaLajeInvalida}
              />
            )}

            {modoUpload === "unico" ? (
              <Dropzone
                onFileSelected={(file) => {
                  setOrigem("pdf");
                  void selectFile(
                    file,
                    activeScope.itemIds,
                    premissasEstruturais,
                  );
                }}
                selectedFileName={selectedFileName}
                disabled={areaLajeInvalida}
              />
            ) : (
              <MultiFileDropzone
                onProcessFiles={(arquivos, dataReferencia) => {
                  setOrigem("pdf");
                  void processMultiFiles(
                    arquivos,
                    dataReferencia,
                    activeScope.itemIds,
                    premissasEstruturais,
                  );
                }}
                disabled={areaLajeInvalida}
              />
            )}
          </div>
        </section>
        <aside
          aria-label="Demonstração e histórico"
          hidden={processing}
          className="min-w-0 space-y-6 lg:border-l lg:pl-8"
        >
          <SampleProjectsBanner
            onSelectSample={(sample) => {
              setOrigem("amostra");
              loadSampleProject(sample, activeScope.itemIds);
            }}
          />
          <RecentHistoryList
            itens={historico}
            onSelectHistory={(item) => {
              setOrigem(item.isSample ? "amostra-historico" : "historico");
              loadHistoryProject(item);
            }}
            onRemoveHistory={(id) => removerDoHistorico(id)}
            onClearHistory={() => limparHistorico()}
          />
        </aside>
      </div>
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

const subscribeToHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

function UploadCard() {
  // O escopo salvo é local ao navegador; monte os controles após a hidratação.
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot,
  );
  return hydrated ? (
    <UploadWorkspace />
  ) : (
    <p role="status" className="py-8 text-sm text-muted-foreground">
      Carregando espaço de trabalho...
    </p>
  );
}

export { UploadCard };
