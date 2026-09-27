"use client";

import { useId, useState, type ChangeEvent, type DragEvent } from "react";

import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { ACCEPTED_FILE_MIME_TYPE } from "@/lib/upload/validation";

type DropzoneProps = {
  onFileSelected: (file: File) => void;
  selectedFileName?: string | null;
  className?: string;
  disabled?: boolean;
};

function Dropzone({
  onFileSelected,
  selectedFileName,
  className,
  disabled = false,
}: DropzoneProps) {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);

    const file = disabled ? undefined : event.dataTransfer.files?.[0];
    if (file && !disabled) onFileSelected(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onFileSelected(file);
    event.target.value = "";
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-dragging={isDragging || undefined}
      aria-disabled={disabled}
      className={cn(
        "flex min-h-56 w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-border bg-card px-6 py-10 text-center transition-colors",
        "hover:border-ring hover:bg-muted/50",
        "has-[:focus-visible]:border-ring has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
        "data-[dragging]:border-ring data-[dragging]:bg-muted/60",
        disabled && "cursor-not-allowed opacity-50",
        className,
      )}
    >
      <input
        id={inputId}
        type="file"
        aria-label="Selecionar e analisar PDF de arquitetura"
        accept={`${ACCEPTED_FILE_MIME_TYPE},.pdf`}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
      <Icon
        name={selectedFileName ? "description" : "upload_file"}
        size={32}
        className="text-muted-foreground"
      />
      {selectedFileName ? (
        <p className="max-w-full truncate text-sm font-medium text-foreground">
          {selectedFileName}
        </p>
      ) : (
        <>
          <p className="text-sm font-medium text-foreground">
            Arraste sua planta baixa aqui ou clique para selecionar
          </p>
          <span className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Selecionar e analisar PDF
          </span>
          <p className="text-xs text-muted-foreground">PDF, até 10MB</p>
        </>
      )}
    </label>
  );
}

export { Dropzone };
