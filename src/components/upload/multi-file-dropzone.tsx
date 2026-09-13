"use client";

import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { Icon } from "@/components/ui/icon";
import { inferirDisciplinaPorNomeArquivo } from "@/lib/ia/disciplinas/classificador";
import type { DisciplinaDocumento } from "@/types/multidocumento";

export interface ArquivoComDisciplina {
  id: string;
  file: File;
  disciplina: DisciplinaDocumento;
}

interface MultiFileDropzoneProps {
  onProcessFiles: (
    arquivos: ArquivoComDisciplina[],
    dataReferencia?: string,
  ) => void;
  disabled?: boolean;
}

const NOMES_DISCIPLINAS: Record<DisciplinaDocumento, { label: string; icon: string }> = {
  arquitetura: { label: "Arquitetura", icon: "architecture" },
  estrutural: { label: "Estrutural", icon: "foundation" },
  eletrico: { label: "Elétrica", icon: "bolt" },
  hidrossanitario: { label: "Hidrossanitário", icon: "water_drop" },
};

export function MultiFileDropzone({
  onProcessFiles,
  disabled = false,
}: MultiFileDropzoneProps) {
  const [arquivos, setArquivos] = useState<ArquivoComDisciplina[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [dataReferencia, setDataReferencia] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const inputRef = useRef<HTMLInputElement>(null);

  function adicionarArquivos(novosFiles: FileList | File[]) {
    const arr = Array.from(novosFiles).filter(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
    );

    if (arr.length === 0) return;

    const mapeados: ArquivoComDisciplina[] = arr.map((f) => ({
      id: `${f.name}-${Date.now()}-${Math.random()}`,
      file: f,
      disciplina: inferirDisciplinaPorNomeArquivo(f.name),
    }));

    setArquivos((prev) => [...prev, ...mapeados]);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    if (e.dataTransfer.files) {
      adicionarArquivos(e.dataTransfer.files);
    }
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function handleChangeDisciplina(id: string, novaDisciplina: DisciplinaDocumento) {
    setArquivos((prev) =>
      prev.map((a) => (a.id === id ? { ...a, disciplina: novaDisciplina } : a)),
    );
  }

  function handleRemoverArquivo(id: string) {
    setArquivos((prev) => prev.filter((a) => a.id !== id));
  }

  function handleEnviar() {
    if (arquivos.length > 0) {
      onProcessFiles(arquivos, dataReferencia);
    }
  }

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Área de Dropzone */}
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload de pranchas complementares em PDF"
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
          isDragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : "border-border hover:border-primary/50 bg-card/50"
        } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,application/pdf"
          disabled={disabled}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.files) adicionarArquivos(e.target.files);
          }}
          className="hidden"
        />

        <div className="flex flex-col items-center gap-2">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <Icon name="cloud_upload" className="text-2xl" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Arraste pranchas em PDF ou clique para selecionar múltiplos arquivos
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Suporta Arquitetônico, Estrutural, Elétrico e Hidrossanitário
            </p>
          </div>
        </div>
      </div>

      {/* Lista de Pranchas Carregadas */}
      {arquivos.length > 0 && (
        <div className="flex flex-col gap-3 bg-muted/30 p-4 rounded-xl border border-border">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pranchas Selecionadas ({arquivos.length})
            </span>
            <button
              type="button"
              onClick={() => setArquivos([])}
              className="text-xs text-destructive hover:underline"
            >
              Limpar todas
            </button>
          </div>

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
            {arquivos.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-lg bg-card border border-border text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3">
                  <span className="text-primary flex-shrink-0">
                    <Icon name={NOMES_DISCIPLINAS[item.disciplina].icon} />
                  </span>
                  <span className="truncate font-medium text-foreground" title={item.file.name}>
                    {item.file.name}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    ({(item.file.size / (1024 * 1024)).toFixed(1)} MB)
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <select
                    value={item.disciplina}
                    onChange={(e) =>
                      handleChangeDisciplina(item.id, e.target.value as DisciplinaDocumento)
                    }
                    disabled={disabled}
                    className="text-xs bg-muted border border-border rounded-md px-2 py-1 text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                    aria-label={`Disciplina para ${item.file.name}`}
                  >
                    <option value="arquitetura">Arquitetura</option>
                    <option value="estrutural">Estrutural</option>
                    <option value="eletrico">Elétrica</option>
                    <option value="hidrossanitario">Hidrossanitário</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoverArquivo(item.id)}
                    disabled={disabled}
                    className="text-muted-foreground hover:text-destructive p-1 rounded-md transition-colors"
                    title="Remover arquivo"
                    aria-label={`Remover ${item.file.name}`}
                  >
                    <Icon name="close" className="text-base" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Controle de Vigência Temporal do Orçamento (Issue #85) */}
          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
            <label
              htmlFor="data-vigencia-sinapi"
              className="flex items-center gap-1 cursor-pointer"
            >
              <Icon name="history" className="text-sm" />
              Data de Vigência SINAPI:
            </label>
            <input
              id="data-vigencia-sinapi"
              aria-label="Data de Vigência SINAPI"
              type="date"
              value={dataReferencia}
              onChange={(e) => setDataReferencia(e.target.value)}
              className="bg-card border border-border rounded px-2 py-0.5 text-foreground text-xs"
            />
          </div>

          {/* Botão de Envio Multi-Documento */}
          <button
            type="button"
            onClick={handleEnviar}
            disabled={disabled || arquivos.length === 0}
            className="w-full mt-2 py-2.5 px-4 rounded-lg bg-primary text-primary-foreground font-medium text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"
          >
            <Icon name="play_arrow" className="text-lg" />
            Processar {arquivos.length} Prancha(s) Multi-Disciplinar
          </button>
        </div>
      )}
    </div>
  );
}
