import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";

type UploadErrorProps = {
  message: string;
  onRetry: () => void;
};

function UploadError({ message, onRetry }: UploadErrorProps) {
  return (
    <div
      role="alert"
      className="flex w-full flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-6 py-8 text-center"
    >
      <Icon name="error" className="text-destructive" size={28} />
      <p className="text-sm font-medium text-destructive">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <Icon name="refresh" />
        Tentar novamente
      </Button>
    </div>
  );
}

export { UploadError };
