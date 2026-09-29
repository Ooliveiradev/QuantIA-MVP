"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import {
  gerarConfiguracaoPadrao,
  gerarParecerExecutivo,
} from "@/lib/export/agent";
import { exportarParaExcel } from "@/lib/export/excel-exporter";
import type {
  ConfiguracaoExportacao,
  DadosExportacao,
  PerfilExportacao,
  TemaExportacao,
} from "@/lib/export/types";

interface ExportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dados: DadosExportacao;
}

const PERFIS: Array<{
  id: PerfilExportacao;
  titulo: string;
  subtitulo: string;
  icone: string;
}> = [
  {
    id: "comercial",
    titulo: "Levantamento Executivo",
    subtitulo:
      "Apresentação limpa para clientes, foco em áreas e acabamentos nobres.",
    icone: "badge",
  },
  {
    id: "tecnico",
    titulo: "Levantamento Técnico de Obra",
    subtitulo:
      "Composições SINAPI/TCPO, consumos unitários e fórmulas dinâmicas.",
    icone: "engineering",
  },
  {
    id: "auditoria",
    titulo: "Auditoria & Conformidade",
    subtitulo:
      "Rastreabilidade elo a elo, pranchas e apontamentos de verificação.",
    icone: "verified_user",
  },
];

const TEMAS: Array<{
  id: TemaExportacao;
  nome: string;
  corHex: string;
  subCorHex: string;
}> = [
  {
    id: "navy",
    nome: "Executive Navy",
    corHex: "#0F172A",
    subCorHex: "#0284C7",
  },
  {
    id: "emerald",
    nome: "Emerald Obra",
    corHex: "#064E3B",
    subCorHex: "#059669",
  },
  {
    id: "graphite",
    nome: "Graphite Índigo",
    corHex: "#18181B",
    subCorHex: "#4F46E5",
  },
];

function SecaoIdentificacao({
  config,
  onChange,
}: {
  config: ConfiguracaoExportacao;
  onChange: (patch: Partial<ConfiguracaoExportacao>) => void;
}) {
  return (
    <div className="space-y-3">
      <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
        <Icon name="business" size={16} className="text-muted-foreground" />
        <span>Identificação do Empreendimento</span>
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1 sm:col-span-2">
          <label
            htmlFor="nome-projeto"
            className="block font-medium text-foreground text-[11px]"
          >
            Nome do Projeto / Obra
          </label>
          <input
            id="nome-projeto"
            type="text"
            value={config.nomeProjeto}
            onChange={(e) => onChange({ nomeProjeto: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs text-foreground shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Ex.: Residencial Horizonte - Torre A"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="nome-cliente"
            className="block font-medium text-foreground text-[11px]"
          >
            Cliente / Contratante
          </label>
          <input
            id="nome-cliente"
            type="text"
            value={config.nomeCliente ?? ""}
            onChange={(e) => onChange({ nomeCliente: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs text-foreground shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Ex.: Construtora Silva & Filhos"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="resp-tecnico"
            className="block font-medium text-foreground text-[11px]"
          >
            Responsável Técnico (CREA/CAU)
          </label>
          <input
            id="resp-tecnico"
            type="text"
            value={config.responsavelTecnico ?? ""}
            onChange={(e) => onChange({ responsavelTecnico: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs text-foreground shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="Ex.: Eng. Maria Santos - CREA 12345/D"
          />
        </div>
      </div>
    </div>
  );
}

function SecaoPerfis({
  perfilSelecionado,
  onSelect,
}: {
  perfilSelecionado: PerfilExportacao;
  onSelect: (perfil: PerfilExportacao) => void;
}) {
  return (
    <div className="space-y-2">
      <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
        <Icon name="tune" size={16} className="text-muted-foreground" />
        <span>Perfil e Finalidade do Documento</span>
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {PERFIS.map((p) => {
          const isSelected = perfilSelecionado === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              className={`flex flex-col items-start p-3 rounded-lg border text-left transition-all ${
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                  : "border-border/60 hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1 text-xs">
                <Icon
                  name={p.icone}
                  size={16}
                  className={
                    isSelected ? "text-primary" : "text-muted-foreground"
                  }
                />
                <span>{p.titulo}</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                {p.subtitulo}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SecaoTemas({
  temaSelecionado,
  onSelect,
}: {
  temaSelecionado: TemaExportacao;
  onSelect: (tema: TemaExportacao) => void;
}) {
  return (
    <div className="space-y-2">
      <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
        <Icon name="palette" size={16} className="text-muted-foreground" />
        <span>Paleta de Cores e Estética Executiva</span>
      </h4>
      <div className="grid grid-cols-3 gap-2">
        {TEMAS.map((t) => {
          const isSelected = temaSelecionado === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t.id)}
              className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all ${
                isSelected
                  ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                  : "border-border/60 hover:bg-muted/50"
              }`}
            >
              <div className="flex -space-x-1 shrink-0">
                <span
                  className="w-4 h-4 rounded-full border border-background shadow-xs"
                  style={{ backgroundColor: t.corHex }}
                />
                <span
                  className="w-4 h-4 rounded-full border border-background shadow-xs"
                  style={{ backgroundColor: t.subCorHex }}
                />
              </div>
              <span className="font-medium text-foreground text-xs truncate">
                {t.nome}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SecaoAbas({
  config,
  onChange,
}: {
  config: ConfiguracaoExportacao;
  onChange: (patch: Partial<ConfiguracaoExportacao>) => void;
}) {
  return (
    <div className="space-y-2">
      <h4 className="font-semibold text-foreground flex items-center gap-1.5 text-sm">
        <Icon name="view_agenda" size={16} className="text-muted-foreground" />
        <span>Abas Inclusas na Planilha</span>
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <label className="flex items-center gap-2 p-2 rounded-md border border-border/60 hover:bg-muted/40 cursor-pointer">
          <input
            type="checkbox"
            checked={config.incluirAbaMemoria}
            onChange={(e) => onChange({ incluirAbaMemoria: e.target.checked })}
            className="rounded border-input text-primary focus:ring-primary"
          />
          <span className="text-foreground text-[11px] font-medium">
            Memória de Cálculo
          </span>
        </label>

        <label className="flex items-center gap-2 p-2 rounded-md border border-border/60 hover:bg-muted/40 cursor-pointer">
          <input
            type="checkbox"
            checked={config.incluirAbaAmbientes}
            onChange={(e) =>
              onChange({ incluirAbaAmbientes: e.target.checked })
            }
            className="rounded border-input text-primary focus:ring-primary"
          />
          <span className="text-foreground text-[11px] font-medium">
            Ambientes Auditados
          </span>
        </label>

        <label className="flex items-center gap-2 p-2 rounded-md border border-border/60 hover:bg-muted/40 cursor-pointer">
          <input
            type="checkbox"
            checked={config.incluirAbaInconsistencias}
            onChange={(e) =>
              onChange({ incluirAbaInconsistencias: e.target.checked })
            }
            className="rounded border-input text-primary focus:ring-primary"
          />
          <span className="text-foreground text-[11px] font-medium">
            Inconsistências
          </span>
        </label>
      </div>
    </div>
  );
}

function SecaoParecer({
  parecerTexto,
  onChangeParecer,
  onRegenerar,
}: {
  parecerTexto: string;
  onChangeParecer: (texto: string) => void;
  onRegenerar: () => void;
}) {
  return (
    <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-foreground text-xs">
          <Icon name="auto_awesome" size={15} className="text-sky-500" />
          <span>Parecer Executivo Gerado pelo Agente</span>
        </div>
        <button
          type="button"
          onClick={onRegenerar}
          className="text-[11px] text-primary hover:underline flex items-center gap-1"
          title="Regenerar parecer com base nas premissas"
        >
          <Icon name="refresh" size={13} />
          <span>Regenerar</span>
        </button>
      </div>

      <label htmlFor="parecer-executivo" className="sr-only">
        Parecer executivo técnico e comercial do levantamento
      </label>
      <textarea
        id="parecer-executivo"
        rows={3}
        value={parecerTexto}
        onChange={(e) => onChangeParecer(e.target.value)}
        className="w-full rounded-md border border-input bg-background p-2 text-[11px] text-foreground font-sans leading-relaxed focus:outline-none focus:ring-1 focus:ring-ring"
        placeholder="Síntese técnica e comercial do levantamento..."
      />
      <p className="text-[10px] text-muted-foreground">
        Este texto é inserido na capa da aba Resumo da planilha Excel, trazendo
        contexto técnico de alto padrão para quem ler o arquivo.
      </p>
    </div>
  );
}

interface ExportModalContentProps {
  onOpenChange: (open: boolean) => void;
  dados: DadosExportacao;
}

function ExportModalContent({ onOpenChange, dados }: ExportModalContentProps) {
  const [config, setConfig] = useState<ConfiguracaoExportacao>(() =>
    gerarConfiguracaoPadrao(dados),
  );
  const [parecerTexto, setParecerTexto] = useState<string>(() =>
    gerarParecerExecutivo(dados, gerarConfiguracaoPadrao(dados)),
  );
  const [isExportando, setIsExportando] = useState(false);

  function handlePerfilChange(perfil: PerfilExportacao) {
    const novaConfig = { ...config, perfil };
    setConfig(novaConfig);
    setParecerTexto(gerarParecerExecutivo(dados, novaConfig));
  }

  function handleRegenerarParecer() {
    setParecerTexto(gerarParecerExecutivo(dados, config));
  }

  async function handleExportar() {
    try {
      setIsExportando(true);
      const configFinal: ConfiguracaoExportacao = {
        ...config,
        parecerPersonalizado: parecerTexto.trim() || undefined,
      };
      await exportarParaExcel(dados, configFinal);
      onOpenChange(false);
    } catch (error) {
      console.error("Falha na exportação personalizada:", error);
    } finally {
      setIsExportando(false);
    }
  }

  return (
    <DialogPopup className="max-w-2xl max-h-[90vh] flex flex-col p-6">
      <DialogHeader className="pb-2 border-b border-border/60">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
            <Icon name="smart_toy" size={15} />
            <span>Agente Exportador Inteligente</span>
          </span>
        </div>
        <DialogTitle className="text-xl">
          Personalizar Planilha Executiva (Excel)
        </DialogTitle>
        <DialogDescription>
          Defina a identidade do cliente, o objetivo do levantamento e a paleta
          visual da planilha gerada.
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1 text-xs">
        <SecaoIdentificacao
          config={config}
          onChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
        />
        <SecaoPerfis
          perfilSelecionado={config.perfil}
          onSelect={handlePerfilChange}
        />
        <SecaoTemas
          temaSelecionado={config.tema}
          onSelect={(tema) => setConfig((prev) => ({ ...prev, tema }))}
        />
        <SecaoAbas
          config={config}
          onChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
        />
        <SecaoParecer
          parecerTexto={parecerTexto}
          onChangeParecer={setParecerTexto}
          onRegenerar={handleRegenerarParecer}
        />
      </div>

      <DialogFooter className="pt-3 border-t border-border/60 flex items-center justify-between sm:justify-between w-full">
        <DialogClose
          render={
            <Button variant="outline" size="sm">
              Cancelar
            </Button>
          }
        />

        <Button
          onClick={handleExportar}
          disabled={isExportando}
          size="sm"
          className="flex items-center gap-1.5 shadow-sm"
        >
          <Icon
            name={isExportando ? "hourglass_empty" : "file_download"}
            size={16}
          />
          <span>
            {isExportando
              ? "Formatando Planilha..."
              : "Exportar Planilha Executiva (.xlsx)"}
          </span>
        </Button>
      </DialogFooter>
    </DialogPopup>
  );
}

export function ExportModal({ open, onOpenChange, dados }: ExportModalProps) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      {open && <ExportModalContent onOpenChange={onOpenChange} dados={dados} />}
    </DialogRoot>
  );
}
