import { Icon } from "@/components/ui/icon";
import type { UploadStage } from "@/types/upload";

type ProcessingStage = Extract<
  UploadStage,
  "uploading" | "analyzing" | "calculating"
>;

const STAGE_LABELS: Record<ProcessingStage, string> = {
  uploading: "Enviando projeto...",
  analyzing: "Analisando ambientes...",
  calculating: "Calculando materiais...",
};

type UploadStageIndicatorProps = {
  stage: ProcessingStage;
};

function UploadStageIndicator({ stage }: UploadStageIndicatorProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-56 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-6 py-12 text-sm font-medium text-foreground"
    >
      <Icon
        name="progress_activity"
        size={20}
        className="shrink-0 animate-spin text-muted-foreground"
      />
      <span key={stage} className="animate-in fade-in duration-300">
        {STAGE_LABELS[stage]}
      </span>
    </div>
  );
}

export { UploadStageIndicator };
