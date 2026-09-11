"use client";

import * as React from "react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import {
  LABELS_TIPO_PROBLEMA,
  TIPOS_PROBLEMA,
  type ContextoTecnicoReporte,
  type ReporteApiResponse,
  type TipoProblema,
} from "@/types/reporte";

interface ReportSuccessViewProps {
  onClose: () => void;
}

function ReportSuccessView({ onClose }: ReportSuccessViewProps) {
  return (
    <div className="my-4 flex flex-col items-center justify-center gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-6 text-center text-foreground">
      <Icon
        name="check_circle"
        size={42}
        className="text-emerald-500"
        fill
      />
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold text-base">Relato enviado com sucesso!</h3>
        <p className="text-sm text-muted-foreground">
          Obrigado pelo retorno. O contexto técnico foi registrado e será
          analisado para aprimorar os próximos cálculos.
        </p>
      </div>
      <DialogClose render={<Button className="mt-2" onClick={onClose}>Concluir</Button>} />
    </div>
  );
}

interface TechnicalContextInspectorProps {
  contexto?: Partial<ContextoTecnicoReporte>;
}

function TechnicalContextInspector({ contexto }: TechnicalContextInspectorProps) {
  const [showTechContext, setShowTechContext] = useState(false);

  return (
    <div className="rounded-lg border border-border/60 bg-card p-3 text-xs">
      <button
        type="button"
        onClick={() => setShowTechContext(!showTechContext)}
        className="flex w-full items-center justify-between text-left font-medium text-muted-foreground hover:text-foreground"
      >
        <span className="flex items-center gap-1.5">
          <Icon name="info" size={16} />
          Contexto técnico anexado automaticamente
        </span>
        <Icon
          name={showTechContext ? "expand_less" : "expand_more"}
          size={18}
        />
      </button>

      {showTechContext && (
        <div className="mt-2 space-y-1 rounded bg-muted/50 p-2 font-mono text-[11px] text-muted-foreground break-all">
          <div>
            <strong>Versão Prompt:</strong> {contexto?.promptVersion ?? "v3"}
          </div>
          <div>
            <strong>Modelo Gemini:</strong>{" "}
            {contexto?.geminiModel ?? "gemini-flash-lite-latest"}
          </div>
          {contexto?.projetoId && (
            <div>
              <strong>Projeto:</strong> {contexto.projetoId}
            </div>
          )}
          <div>
            <strong>Extracao JSON:</strong>{" "}
            {contexto?.extracaoJson ? "Presente (anexado)" : "Não disponível"}
          </div>
          <div>
            <strong>Resultado Calculado:</strong>{" "}
            {contexto?.resultadoCalculo ? "Presente (anexado)" : "Não disponível"}
          </div>
        </div>
      )}
    </div>
  );
}

interface ReportIssueFormProps {
  contexto?: Partial<ContextoTecnicoReporte>;
  onSuccess: () => void;
  onCancel: () => void;
}

function ReportIssueForm({ contexto, onSuccess, onCancel }: ReportIssueFormProps) {
  const [tipoProblema, setTipoProblema] = useState<TipoProblema>("area_incorreta");
  const [descricao, setDescricao] = useState("");
  const [plantaFile, setPlantaFile] = useState<File | null>(null);
  const [consentimento, setConsentimento] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPlantaFile(file);
    if (!file) {
      setConsentimento(false);
    }
  };

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (descricao.trim().length < 5) {
      setErrorMessage("A descrição deve ter pelo menos 5 caracteres.");
      return;
    }

    if (plantaFile && !consentimento) {
      setErrorMessage(
        "É obrigatório confirmar o consentimento para envio do arquivo da planta.",
      );
      return;
    }

    setErrorMessage("");

    startTransition(async () => {
      try {
        const fullContexto: ContextoTecnicoReporte = {
          projetoId: contexto?.projetoId ?? null,
          promptVersion: contexto?.promptVersion ?? "v3",
          geminiModel: contexto?.geminiModel ?? "gemini-flash-lite-latest",
          extracaoJson: contexto?.extracaoJson ?? null,
          resultadoCalculo: contexto?.resultadoCalculo ?? null,
          inconsistencias: contexto?.inconsistencias ?? null,
          userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
          url: typeof window !== "undefined" ? window.location.href : null,
          timestamp: new Date().toISOString(),
        };

        const formData = new FormData();
        formData.append("tipoProblema", tipoProblema);
        formData.append("descricao", descricao.trim());
        formData.append("consentimentoPlanta", String(consentimento));
        formData.append("contextoTecnico", JSON.stringify(fullContexto));

        if (plantaFile) {
          formData.append("file", plantaFile);
        }

        const response = await fetch("/api/reportes", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const errorData = (await response.json().catch(() => null)) as ReporteApiResponse | null;
          setErrorMessage(
            errorData?.message || "Ocorreu um erro ao enviar o relato. Tente novamente.",
          );
          return;
        }

        const data = (await response.json().catch(() => null)) as ReporteApiResponse | null;
        if (data?.status === "ok") {
          onSuccess();
        } else {
          setErrorMessage(
            data?.message || "Ocorreu um erro ao enviar o relato. Tente novamente.",
          );
        }
      } catch {
        setErrorMessage(
          "Falha de conexão com o servidor. Verifique sua rede e tente novamente.",
        );
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <Icon name="error" size={18} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Categoria do Problema */}
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="tipo-problema"
          className="text-xs font-semibold text-foreground uppercase tracking-wider"
        >
          Categoria do problema
        </label>
        <select
          id="tipo-problema"
          value={tipoProblema}
          onChange={(e) => setTipoProblema(e.target.value as TipoProblema)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
        >
          {TIPOS_PROBLEMA.map((tipo) => (
            <option key={tipo} value={tipo}>
              {LABELS_TIPO_PROBLEMA[tipo]}
            </option>
          ))}
        </select>
      </div>

      {/* Descrição Livre */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="descricao-problema"
            className="text-xs font-semibold text-foreground uppercase tracking-wider"
          >
            Descrição do ocorrido
          </label>
          <span className="text-xs text-muted-foreground">
            {descricao.length} / 2000
          </span>
        </div>
        <textarea
          id="descricao-problema"
          required
          rows={4}
          maxLength={2000}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Exemplo: Na prancha original a área da suíte é 18m², mas o cálculo considerou 12m²..."
          className="w-full resize-none rounded-lg border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {/* Upload opcional de planta com trava LGPD */}
      <div className="flex flex-col gap-2 rounded-lg border border-border/80 bg-muted/30 p-3.5">
        <label htmlFor="planta-upload" className="flex items-center gap-2 cursor-pointer">
          <Icon name="attach_file" size={18} className="text-muted-foreground" />
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
            Anexar planta em PDF (Opcional)
          </span>
        </label>
        <p className="text-xs text-muted-foreground">
          Enviar o PDF da planta permite reproduzir exatamente a extração com o
          modelo de IA.
        </p>

        <input
          type="file"
          accept="application/pdf,.pdf"
          id="planta-upload"
          aria-label="Anexar planta em PDF (Opcional)"
          onChange={handleFileChange}
          className="text-xs file:mr-2 file:rounded-md file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-secondary-foreground hover:file:bg-secondary/80"
        />

        {plantaFile && (
          <div className="mt-2 flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-foreground">
            <input
              type="checkbox"
              id="consentimento-lgpd"
              checked={consentimento}
              onChange={(e) => setConsentimento(e.target.checked)}
              className="mt-0.5 size-4 rounded border-border text-primary focus:ring-ring"
              required
            />
            <label htmlFor="consentimento-lgpd" className="leading-relaxed">
              <strong>Consentimento de privacidade:</strong> Concordo em
              compartilhar o arquivo da planta baixa para fins exclusivos de
              diagnóstico técnico e melhoria contínua dos modelos do QuantIA.
            </label>
          </div>
        )}
      </div>

      <TechnicalContextInspector contexto={contexto} />

      <DialogFooter>
        <DialogClose render={<Button variant="outline" type="button" onClick={onCancel}>Cancelar</Button>} />
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <span className="flex items-center gap-1.5">
              <Icon name="progress_activity" size={16} className="animate-spin" />
              Enviando...
            </span>
          ) : (
            "Enviar reporte"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

interface ReportIssueModalProps {
  children?: React.ReactNode;
  contextoTecnico?: Partial<ContextoTecnicoReporte>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ReportIssueModal({
  children,
  contextoTecnico,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: ReportIssueModalProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const handleOpenChange = setControlledOpen ?? setUncontrolledOpen;

  const [isSuccess, setIsSuccess] = useState(false);

  const handleClose = () => {
    handleOpenChange(false);
    setIsSuccess(false);
  };

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={(next) => {
        handleOpenChange(next);
        if (!next) {
          setIsSuccess(false);
        }
      }}
    >
      {children && <DialogTrigger render={children as React.ReactElement} />}

      <DialogPopup className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-foreground">
            <Icon name="report_problem" size={22} className="text-amber-500" />
            <DialogTitle>Reportar problema</DialogTitle>
          </div>
          <DialogDescription>
            Ajude a aprimorar o QuantIA. Seu relato gera diagnósticos técnicos para
            evolução do motor de extração e cálculo.
          </DialogDescription>
        </DialogHeader>

        {isSuccess ? (
          <ReportSuccessView onClose={handleClose} />
        ) : (
          <ReportIssueForm
            contexto={contextoTecnico}
            onSuccess={() => setIsSuccess(true)}
            onCancel={handleClose}
          />
        )}
      </DialogPopup>
    </DialogRoot>
  );
}
