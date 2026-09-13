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
import type { ActiveScope } from "@/types/scope";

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

  function handleApplyScope(newScope: ActiveScope) {
    setActiveScope(newScope);
    if (newScope.id) {
      salvarEscopoAtivoId(newScope.id);
    }
  }

  if (state.stage === "success") {
    return (
      <ResultsDashboard
        fileName={state.fileName}
        resultado={state.resultado}
        inconsistencias={state.inconsistencias}
        ambientes={state.extractionData?.ambientes}
        esquadrias={state.extractionData?.esquadrias}
        peDireitoExtraido={state.extractionData?.pe_direito_m}
        scopeItemIds={activeScope.itemIds}
        contextoTecnico={{
          projetoId: state.extractionData?.projeto ?? state.fileName,
          promptVersion: state.promptVersion ?? "v3",
          geminiModel: state.modelo ?? "gemini-flash-lite-latest",
          extracaoJson: (state.extractionData as unknown as Record<string, unknown>) ?? null,
          resultadoCalculo: (state.resultado as unknown as Record<string, unknown>) ?? null,
          inconsistencias: state.inconsistencias,
        }}
        onReset={reset}
      />
    );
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

      {modoUpload === "unico" ? (
        <Dropzone
          onFileSelected={(file) => selectFile(file, activeScope.itemIds)}
          selectedFileName={selectedFileName}
        />
      ) : (
        <MultiFileDropzone
          onProcessFiles={(arquivos, dataReferencia) =>
            processMultiFiles(arquivos, dataReferencia, activeScope.itemIds)
          }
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
