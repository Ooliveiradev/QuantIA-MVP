import { useEffect, useRef } from "react";
import { StatusBadge } from "@/components/brand/status-badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ExportMenu } from "@/components/dashboard/export-menu";
import type { DadosExportacao } from "@/lib/export/types";

export type OrigemResultado =
  "pdf" | "amostra" | "historico" | "amostra-historico";

const ROTULOS_ORIGEM: Record<OrigemResultado, string> = {
  pdf: "processado com sucesso",
  amostra: "Amostra fictícia",
  historico: "Histórico local",
  "amostra-historico": "Amostra fictícia do histórico",
};

export function ResultsHeader({
  fileName,
  projectName,
  origem,
  dados,
  onReset,
}: {
  fileName: string;
  projectName: string;
  origem: OrigemResultado;
  dados: DadosExportacao;
  onReset: () => void;
}) {
  const demonstracao = origem === "amostra" || origem === "amostra-historico";
  const historico = origem === "historico" || origem === "amostra-historico";
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    tituloRef.current?.focus();
  }, []);
  return (
    <>
      {demonstracao && (
        <p className="border-l-4 border-primary bg-muted px-4 py-3 text-sm font-medium">
          Demonstração com dados fictícios. Nenhum PDF foi analisado para gerar
          esta amostra.
        </p>
      )}
      {historico && (
        <p className="text-sm text-muted-foreground">
          Resultado recuperado do histórico local. O histórico não preserva o
          PDF, as esquadrias nem todas as premissas originais; confira os dados
          antes de reutilizar o levantamento.
        </p>
      )}
      <div className="flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-center print:hidden">
        <div className="min-w-0 space-y-2">
          <h1
            ref={tituloRef}
            tabIndex={-1}
            className="break-words text-2xl font-semibold"
          >
            {projectName}
          </h1>
          {projectName !== fileName && (
            <p className="break-all text-xs text-muted-foreground">
              {fileName}
            </p>
          )}
          <StatusBadge tone={origem === "pdf" ? "success" : "neutral"}>
            {ROTULOS_ORIGEM[origem]}
          </StatusBadge>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <ExportMenu dados={dados} />
          <Button variant="outline" size="sm" onClick={onReset}>
            <Icon name="upload_file" size={16} />
            Enviar outro arquivo
          </Button>
        </div>
      </div>
    </>
  );
}
