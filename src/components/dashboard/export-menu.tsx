"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  exportarParaExcel,
  sanitizarNomeArquivo,
} from "@/lib/export/excel-exporter";
import { gerarRelatorioCsv } from "@/lib/export/csv-exporter";
import { baixarBlobNoNavegador } from "@/lib/export/download";
import type { DadosExportacao } from "@/lib/export/types";

interface ExportMenuProps {
  dados: DadosExportacao;
}

export function ExportMenu({ dados }: ExportMenuProps) {
  const [isExportandoExcel, setIsExportandoExcel] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  async function handleExportarExcel() {
    try {
      setIsExportandoExcel(true);
      await exportarParaExcel(dados);
    } catch (error) {
      console.error("Falha ao exportar para Excel:", error);
    } finally {
      setIsExportandoExcel(false);
      setIsOpen(false);
    }
  }

  function handleExportarCsv() {
    try {
      const conteudoCsv = gerarRelatorioCsv(dados);
      const nomeArquivo = sanitizarNomeArquivo(dados.fileName, "csv");
      baixarBlobNoNavegador(
        conteudoCsv,
        nomeArquivo,
        "text/csv;charset=utf-8;",
      );
    } catch (error) {
      console.error("Falha ao exportar para CSV:", error);
    } finally {
      setIsOpen(false);
    }
  }

  function handleExportarJson() {
    try {
      const conteudoJson = JSON.stringify(dados, null, 2);
      const nomeArquivo = sanitizarNomeArquivo(dados.fileName, "json");
      baixarBlobNoNavegador(
        conteudoJson,
        nomeArquivo,
        "application/json;charset=utf-8;",
      );
    } catch (error) {
      console.error("Falha ao exportar para JSON:", error);
    } finally {
      setIsOpen(false);
    }
  }

  function handleImprimirPdf() {
    setIsOpen(false);
    if (typeof window !== "undefined") {
      window.print();
    }
  }

  return (
    <div className="relative inline-block text-left">
      <div className="relative z-50 flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex items-center gap-1.5 shadow-sm"
          aria-label="Opções de exportação de orçamento"
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <Icon name="file_download" size={16} />
          <span>Exportar Orçamento</span>
          <Icon
            name={isOpen ? "arrow_drop_up" : "arrow_drop_down"}
            size={18}
            className="text-muted-foreground"
          />
        </Button>
      </div>

      {isOpen && (
        <>
          {/* Backdrop invisível para fechar ao clicar fora */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div
            className="absolute right-0 z-50 mt-1.5 w-64 origin-top-right rounded-lg border border-border bg-card p-1.5 shadow-lg animate-in fade-in zoom-in-95 duration-100"
            role="menu"
            aria-orientation="vertical"
          >
            <div className="px-2.5 py-1.5 border-b border-border/60 mb-1">
              <p className="text-xs font-semibold text-foreground">
                Exportação e Rastreabilidade
              </p>
              <p className="text-[11px] text-muted-foreground">
                Compatível com SINAPI, ERPs e propostas
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportarExcel}
              disabled={isExportandoExcel}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50"
              role="menuitem"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Icon name="table_view" size={16} />
              </span>
              <div className="flex flex-col text-left">
                <span className="font-medium">Planilha Excel (.xlsx)</span>
                <span className="text-[10px] text-muted-foreground">
                  5 abas: resumo, materiais e memória
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleExportarCsv}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              role="menuitem"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <Icon name="description" size={16} />
              </span>
              <div className="flex flex-col text-left">
                <span className="font-medium">Tabela Universal (.csv)</span>
                <span className="text-[10px] text-muted-foreground">
                  Compatível com Excel, Sheets e ERPs
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleExportarJson}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              role="menuitem"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-purple-500/10 text-purple-600 dark:text-purple-400">
                <Icon name="data_object" size={16} />
              </span>
              <div className="flex flex-col text-left">
                <span className="font-medium">
                  Relatório Estruturado (.json)
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Interoperabilidade direta com ERPs e orçamentos
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleImprimirPdf}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-foreground hover:bg-muted transition-colors"
              role="menuitem"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Icon name="print" size={16} />
              </span>
              <div className="flex flex-col text-left">
                <span className="font-medium">Imprimir / Salvar PDF</span>
                <span className="text-[10px] text-muted-foreground">
                  Layout A4 executivo para proposta
                </span>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
