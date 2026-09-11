"use client";

import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { Dropzone } from "@/components/upload/dropzone";
import { UploadError } from "@/components/upload/upload-error";
import { UploadStageIndicator } from "@/components/upload/upload-stage-indicator";
import { useFileUpload } from "@/hooks/use-file-upload";

function UploadCard() {
  const { state, selectedFileName, selectFile, reset } = useFileUpload();

  if (state.stage === "success") {
    return (
      <ResultsDashboard
        fileName={state.fileName}
        resultado={state.resultado}
        inconsistencias={state.inconsistencias}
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
        <Dropzone
          onFileSelected={selectFile}
          selectedFileName={selectedFileName}
        />
      )}
    </div>
  );
}

export { UploadCard };
