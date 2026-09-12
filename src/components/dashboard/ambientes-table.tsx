"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  avaliarConfiancaAmbiente,
} from "@/lib/auditor/confianca";
import type { Ambiente, NivelConfianca } from "@/types/extraction";

interface AmbientesTableProps {
  ambientes: Ambiente[];
  onChange: (novosAmbientes: Ambiente[]) => void;
}

function renderBadgeConfianca(confianca?: NivelConfianca, justificativa?: string) {
  switch (confianca) {
    case "baixa":
      return (
        <span
          title={justificativa ?? "Ambiente requer atenção"}
          className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-400"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Atenção
        </span>
      );
    case "media":
      return (
        <span
          title={justificativa ?? "Ambiente sem área explícita ou com incerteza"}
          className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Média
        </span>
      );
    case "alta":
    default:
      return (
        <span
          title={justificativa ?? "Identificado na prancha com alta certeza"}
          className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Alta
        </span>
      );
  }
}

/**
 * Tabela interativa de inspeção e edição inline de ambientes (RF-05, RF-06 e RF-14).
 * Permite ao engenheiro orçamentista revisar, ajustar áreas, alterar acabamentos,
 * adicionar ou remover cômodos, recalculando as quantidades em tempo real.
 */
export function AmbientesTable({ ambientes, onChange }: AmbientesTableProps) {
  const [filtroTexto, setFiltroTexto] = useState("");

  function handleUpdateAmbiente(
    index: number,
    campo: keyof Ambiente,
    valor: string | number | null,
  ) {
    const novos = ambientes.map((amb, i) => {
      if (i !== index) return amb;

      const atualizado = { ...amb, [campo]: valor };
      // Recalcula a pontuação determinística de confiança ao vivo
      const avaliacao = avaliarConfiancaAmbiente(atualizado);
      return {
        ...atualizado,
        confianca: avaliacao.nivel,
        justificativaConfianca: avaliacao.justificativa,
      };
    });

    onChange(novos);
  }

  function handleRemoverAmbiente(index: number) {
    const novos = ambientes.filter((_, i) => i !== index);
    onChange(novos);
  }

  function handleAdicionarAmbiente() {
    const novo: Ambiente = {
      nome: `Novo Cômodo ${ambientes.length + 1}`,
      area_m2: null,
      tipo_acabamento_informado: null,
      pavimento: "Térreo",
      pagina_origem: 1,
      confianca: "media",
      justificativaConfianca: "Ambiente inserido manualmente pelo usuário.",
    };
    onChange([...ambientes, novo]);
  }

  const ambientesFiltrados = ambientes.filter((a) => {
    if (!filtroTexto.trim()) return true;
    const query = filtroTexto.toLowerCase();
    return (
      a.nome.toLowerCase().includes(query) ||
      (a.tipo_acabamento_informado?.toLowerCase().includes(query) ?? false) ||
      (a.pavimento?.toLowerCase().includes(query) ?? false)
    );
  });

  const totalComArea = ambientes.filter((a) => a.area_m2 !== null && a.area_m2 > 0).length;
  const totalSemArea = ambientes.length - totalComArea;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-foreground">
            {ambientes.length} ambiente{ambientes.length === 1 ? "" : "s"} identificado{ambientes.length === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-400 font-medium">
              {totalComArea} com área
            </span>
            {totalSemArea > 0 && (
              <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-400 font-medium">
                {totalSemArea} requer{totalSemArea === 1 ? "" : "m"} atenção
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              placeholder="Filtrar cômodos..."
              aria-label="Filtrar cômodos"
              value={filtroTexto}
              onChange={(e) => setFiltroTexto(e.target.value)}
              className="h-8 w-44 rounded-md border border-input bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <Icon
              name="search"
              size={14}
              className="absolute left-2.5 top-2 text-muted-foreground"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleAdicionarAmbiente}
            className="h-8 text-xs font-medium"
          >
            <Icon name="add" size={16} className="mr-1" />
            Adicionar Cômodo
          </Button>
        </div>
      </div>

      <div className="rounded-md border border-border/80 bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[30%]">Ambiente</TableHead>
              <TableHead className="w-[15%]">Pavimento</TableHead>
              <TableHead className="w-[10%]">Prancha</TableHead>
              <TableHead className="w-[20%]">Acabamento</TableHead>
              <TableHead className="w-[15%] text-right">Área (m²)</TableHead>
              <TableHead className="w-[10%] text-center">Confiança</TableHead>
              <TableHead className="w-10">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ambientesFiltrados.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-6 text-center text-sm text-muted-foreground"
                >
                  Nenhum ambiente encontrado com o filtro aplicado.
                </TableCell>
              </TableRow>
            ) : (
              ambientesFiltrados.map((ambiente) => {
                // localiza o índice real no array original
                const indexReal = ambientes.indexOf(ambiente);
                const areaVazia = ambiente.area_m2 === null || ambiente.area_m2 <= 0;

                return (
                  <TableRow key={indexReal} className="group hover:bg-muted/40 transition-colors">
                    <TableCell className="py-2">
                      <input
                        type="text"
                        value={ambiente.nome}
                        aria-label={`Nome do ambiente ${ambiente.nome}`}
                        onChange={(e) =>
                          handleUpdateAmbiente(indexReal, "nome", e.target.value)
                        }
                        className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-foreground hover:border-input focus:border-input focus:bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </TableCell>

                    <TableCell className="py-2">
                      <input
                        type="text"
                        value={ambiente.pavimento ?? ""}
                        placeholder="—"
                        aria-label={`Pavimento de ${ambiente.nome}`}
                        onChange={(e) =>
                          handleUpdateAmbiente(
                            indexReal,
                            "pavimento",
                            e.target.value.trim() ? e.target.value : null,
                          )
                        }
                        className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-xs text-muted-foreground hover:border-input focus:border-input focus:bg-background focus:text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </TableCell>

                    <TableCell className="py-2 text-xs text-muted-foreground whitespace-nowrap">
                      {ambiente.pagina_origem ? `Pág. ${ambiente.pagina_origem}` : "—"}
                    </TableCell>

                    <TableCell className="py-2">
                      <input
                        type="text"
                        value={ambiente.tipo_acabamento_informado ?? ""}
                        placeholder="Não informado (Padrão)"
                        aria-label={`Acabamento de ${ambiente.nome}`}
                        onChange={(e) =>
                          handleUpdateAmbiente(
                            indexReal,
                            "tipo_acabamento_informado",
                            e.target.value.trim() ? e.target.value : null,
                          )
                        }
                        className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground/60 hover:border-input focus:border-input focus:bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </TableCell>

                    <TableCell className="py-2 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={ambiente.area_m2 ?? ""}
                          placeholder="0,00"
                          aria-label={`Área de ${ambiente.nome}`}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            if (raw === "") {
                              handleUpdateAmbiente(indexReal, "area_m2", null);
                              return;
                            }
                            const val = Number(raw);
                            if (Number.isFinite(val)) {
                              handleUpdateAmbiente(indexReal, "area_m2", val);
                            }
                          }}
                          className={`w-20 rounded px-2 py-1 text-right text-sm font-semibold tabular-nums transition-colors focus:outline-none focus:ring-1 focus:ring-ring ${
                            areaVazia
                              ? "border border-amber-500/60 bg-amber-500/10 text-amber-900 dark:text-amber-200 placeholder:text-amber-600/50"
                              : "border border-transparent bg-transparent text-foreground hover:border-input focus:border-input focus:bg-background"
                          }`}
                        />
                      </div>
                    </TableCell>

                    <TableCell className="py-2 text-center">
                      {renderBadgeConfianca(
                        ambiente.confianca,
                        ambiente.justificativaConfianca,
                      )}
                    </TableCell>

                    <TableCell className="py-2 text-right">
                      <button
                        type="button"
                        aria-label={`Remover ${ambiente.nome}`}
                        onClick={() => handleRemoverAmbiente(indexReal)}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-muted-foreground transition-opacity hover:bg-destructive/10 hover:text-destructive focus:opacity-100"
                      >
                        <Icon name="delete" size={16} />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
