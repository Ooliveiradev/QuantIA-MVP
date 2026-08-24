"use client";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Dropzone } from "@/components/upload/dropzone";
import { UploadError } from "@/components/upload/upload-error";
import { UploadStageIndicator } from "@/components/upload/upload-stage-indicator";
import { useFileUpload } from "@/hooks/use-file-upload";

function UploadCard() {
  const { state, selectedFileName, selectFile, reset } = useFileUpload();

  if (state.stage === "error") {
    return <UploadError message={state.message} onRetry={reset} />;
  }

  if (
    state.stage === "uploading" ||
    state.stage === "analyzing" ||
    state.stage === "calculating"
  ) {
    return <UploadStageIndicator stage={state.stage} />;
  }

  if (state.stage === "success") {
    return (
      <div
        role="status"
        className="flex w-full flex-col items-center gap-3 rounded-xl border border-border bg-muted/30 px-6 py-8 text-center"
      >
        <Icon name="check_circle" className="text-foreground" size={28} />
        <p className="text-sm font-medium text-foreground">
          {state.fileName} recebido e validado com sucesso.
        </p>
        <p className="text-xs text-muted-foreground">
          A extração dos ambientes e o cálculo de materiais serão exibidos aqui
          em breve.
        </p>
        <Button variant="outline" size="sm" onClick={reset}>
          Enviar outro arquivo
        </Button>
      </div>
    );
  }

  return (
    <Dropzone onFileSelected={selectFile} selectedFileName={selectedFileName} />
  );
}

export { UploadCard };
