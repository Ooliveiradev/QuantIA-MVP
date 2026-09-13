"use client";

import { useState, useSyncExternalStore } from "react";

import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { Dropzone } from "@/components/upload/dropzone";
import { ScopeIndicator } from "@/components/upload/scope/scope-indicator";
import { ScopeModal } from "@/components/upload/scope/scope-modal";
import { SampleProjectsBanner } from "@/components/upload/sample-projects-banner";
import { RecentHistoryList } from "@/components/upload/recent-history-list";
import { UploadError } from "@/components/upload/upload-error";
import { UploadStageIndicator } from "@/components/upload/upload-stage-indicator";
import { useFileUpload } from "@/hooks/use-file-upload";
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

function UploadCard() {
  const {
    state,
    selectedFileName,
    selectFile,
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

  const [activeScope, setActiveScope] = useState<ActiveScope>(() => {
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
  });
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  return (
    <div className="mx-auto w-full max-w-lg">
      {state.stage === "error" ? (
        <UploadError message={state.message} onRetry={reset} />
      ) : state.stage === "uploading" ||
        state.stage === "analyzing" ||
        state.stage === "calculating" ? (
        <UploadStageIndicator stage={state.stage} />
      ) : (
        <>
          <ScopeIndicator
            activeScope={activeScope}
            onOpenModal={() => setIsModalOpen(true)}
          />
          <Dropzone
            onFileSelected={(file) => selectFile(file, activeScope.itemIds)}
            selectedFileName={selectedFileName}
          />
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
        </>
      )}
    </div>
  );
}

export { UploadCard };
