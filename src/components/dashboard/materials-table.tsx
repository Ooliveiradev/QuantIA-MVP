"use client";

import { Fragment, useState } from "react";

import { Icon } from "@/components/ui/icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import { obterQuantidadesItem } from "@/lib/calculator/quantidades";
import type { ItemCalculo } from "@/types/calculo";

type MaterialsTableProps = {
  itens: ItemCalculo[];
};

function renderBadgeConfianca(
  confianca?: import("@/types/extraction").NivelConfianca,
) {
  switch (confianca) {
    case "baixa":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-400">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Atenção
        </span>
      );
    case "media":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Média
        </span>
      );
    case "alta":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Alta
        </span>
      );
    default:
      return (
        <span className="text-xs text-muted-foreground">Não informada</span>
      );
  }
}

const APRESENTACAO_ORIGEM = {
  derivado: {
    classe:
      "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30",
    rotulo: "Valor Derivado",
  },
  informado_usuario: {
    classe: "bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/30",
    rotulo: "Informado pelo Usuário",
  },
  lido: {
    classe:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    rotulo: "Lido da Prancha",
  },
};

function formatarQuantidade(valor: number, unidade: string): string {
  return formatarNumeroPtBr(valor, unidade === "m³" ? 4 : 2);
}

interface PainelMemoriaCalculoProps {
  item: ItemCalculo;
}

/**
 * Painel modular de memória de cálculo estruturada (Issue #139 e #84).
 * Renderiza 4 elos auditáveis da cadeia: Origem, Grandeza Base/Perda, Composição Normativa e Aritmética.
 */
function PainelMemoriaCalculo({ item }: PainelMemoriaCalculoProps) {
  const mem = item.memoriaEstruturada;
  const { compra, perdaComercial } = obterQuantidadesItem(item);

  if (!mem) {
    return (
      <div className="py-2.5 px-2 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">
          Memória de cálculo:{" "}
        </span>
        {item.memoria}
      </div>
    );
  }

  const { origem, grandezaBase, unidadeBase, composicao } = mem;
  const apresentacaoOrigem = origem.classeDado
    ? APRESENTACAO_ORIGEM[origem.classeDado]
    : {
        classe: "bg-muted text-muted-foreground",
        rotulo: "Origem não informada",
      };

  return (
    <div className="space-y-3 py-3 px-1 sm:px-2">
      {/* Grid de 3 Cards Modulares */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Card 1: Origem dos Dados */}
        <div className="min-w-0 border-l-2 border-border pl-3">
          <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-border/50 text-xs font-semibold text-foreground">
            <div className="flex items-center gap-1.5">
              <Icon name="pin_drop" size={16} className="text-primary" />
              <span>Origem dos Dados</span>
            </div>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                apresentacaoOrigem.classe
              }`}
            >
              {apresentacaoOrigem.rotulo}
            </span>
          </div>
          <div className="mt-2 space-y-2 text-xs">
            <div>
              <span className="text-[11px] text-muted-foreground block">
                Ambientes ({origem.ambientes.length}):
              </span>
              <div className="flex flex-wrap gap-1 mt-1 max-h-20 overflow-y-auto">
                {origem.ambientes.length > 0 ? (
                  origem.ambientes.map((amb, idx) => (
                    <span
                      key={`${amb}-${idx}`}
                      className="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                    >
                      {amb}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground italic text-[11px]">
                    Nenhum ambiente específico
                  </span>
                )}
              </div>
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Icon name="auto_stories" size={14} className="shrink-0" />
              <span>
                {origem.paginas.length > 0
                  ? `Prancha(s): Pág. ${origem.paginas.join(", ")}`
                  : "Página não informada"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Grandeza Base & Deduções / Perdas */}
        <div className="min-w-0 border-l-2 border-border pl-3">
          <div className="flex items-center gap-1.5 pb-2 border-b border-border/50 text-xs font-semibold text-foreground">
            <Icon name="straighten" size={16} className="text-primary" />
            <span>Grandeza Base & Perda</span>
          </div>
          <div className="mt-2 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Grandeza Base:</span>
              <span className="font-semibold text-foreground tabular-nums">
                {formatarQuantidade(grandezaBase, unidadeBase)} {unidadeBase}
              </span>
            </div>
            {item.quantidadeProjeto !== undefined ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Qtd. Projeto (Líq.):
                </span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatarQuantidade(item.quantidadeProjeto, item.unidade)}{" "}
                  {item.unidade}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">
                Acréscimo Comercial:
              </span>
              <span className="font-medium text-foreground tabular-nums">
                +{formatarNumeroPtBr(perdaComercial * 100, 1)}%
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border/40 pt-1.5">
              <span className="text-muted-foreground font-medium">
                Qtd. Compra:
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatarQuantidade(compra, item.unidade)} {item.unidade}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Composição Normativa */}
        <div className="min-w-0 border-l-2 border-border pl-3">
          <div className="flex items-center gap-1.5 pb-2 border-b border-border/50 text-xs font-semibold text-foreground">
            <Icon name="verified" size={16} className="text-primary" />
            <span>Composição parametrizada</span>
          </div>
          <div className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Referência:</span>
              <span
                className="font-semibold text-foreground truncate max-w-[150px]"
                title={composicao?.fonte ?? "Não informada"}
              >
                {composicao?.fonte ?? "Não informada"}
              </span>
            </div>
            {composicao?.consumoPorUnidade !== undefined ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Consumo por {unidadeBase}:
                </span>
                <span className="font-medium text-foreground tabular-nums">
                  {formatarNumeroPtBr(composicao.consumoPorUnidade)}{" "}
                  {composicao.unidadeConsumo ?? item.unidade}/{unidadeBase}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-border/40 pt-1.5 text-[11px]">
              <span className="text-muted-foreground">
                Data Base / Vigência:
              </span>
              <span className="font-medium text-foreground">
                {composicao?.dataVigencia ?? "Não informada"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Card 4: Memória de Cálculo Aritmética Completa */}
      <div className="rounded-lg border border-border/60 bg-muted/40 p-3 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-foreground mb-1">
          <Icon name="calculate" size={16} className="text-muted-foreground" />
          <span>Memória de cálculo:</span>
          <span className="text-muted-foreground font-normal">
            Fórmula e Cadeia de Cálculo Auditável:
          </span>
        </div>
        <p className="text-muted-foreground leading-relaxed font-mono text-[11px] sm:text-xs">
          {item.memoria}
        </p>
      </div>
    </div>
  );
}

/**
 * Tabela quantitativa de materiais com linha expansível exibindo a memória
 * de cálculo e indicador de confiança ponta a ponta (Epic #5, issues #34, #35 e #83).
 */
function MaterialsTable({ itens }: MaterialsTableProps) {
  const [linhaExpandidaIndex, setLinhaExpandidaIndex] = useState<number | null>(
    null,
  );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Material</TableHead>
          <TableHead
            className="text-right"
            title="Quantidade líquida de projeto sem perdas (padrão SINAPI)"
          >
            Qtd. Projeto
          </TableHead>
          <TableHead
            className="text-right"
            title="Quantidade com perda para compras / canteiro"
          >
            Qtd. Compra
          </TableHead>
          <TableHead>Unidade</TableHead>
          <TableHead>Origem da base</TableHead>
          <TableHead>Confiança</TableHead>
          <TableHead className="w-10">
            <span className="sr-only">Memória de cálculo</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {itens.length === 0 && (
          <TableRow>
            <TableCell
              colSpan={7}
              className="whitespace-normal py-8 text-center text-sm text-muted-foreground"
            >
              Nenhum material calculado. Confira o escopo, as áreas disponíveis
              e as premissas de obra.
            </TableCell>
          </TableRow>
        )}
        {itens.map((item, index) => {
          const expandida = linhaExpandidaIndex === index;
          const painelId = `memoria-calculo-${index}`;

          return (
            <Fragment key={item.material}>
              <TableRow>
                <TableCell className="min-w-44 max-w-72 whitespace-normal font-medium text-foreground">
                  {item.material}
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground font-mono text-xs sm:text-sm">
                  {item.quantidadeProjeto !== undefined
                    ? formatarNumeroPtBr(
                        item.quantidadeProjeto,
                        item.unidade === "m³" ? 4 : 2,
                      )
                    : item.memoriaEstruturada?.quantidadeProjeto !== undefined
                      ? formatarNumeroPtBr(
                          item.memoriaEstruturada.quantidadeProjeto,
                          item.unidade === "m³" ? 4 : 2,
                        )
                      : "—"}
                </TableCell>
                <TableCell className="text-right tabular-nums font-semibold">
                  {formatarNumeroPtBr(
                    obterQuantidadesItem(item).compra,
                    item.unidade === "m³" ? 4 : 2,
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {item.unidade}
                </TableCell>
                <TableCell className="whitespace-normal text-xs text-muted-foreground">
                  {item.memoriaEstruturada?.origem.classeDado
                    ? APRESENTACAO_ORIGEM[
                        item.memoriaEstruturada.origem.classeDado
                      ].rotulo
                    : "Origem não informada"}
                  {item.memoriaEstruturada?.composicao && (
                    <span className="mt-1 block">Consumo parametrizado</span>
                  )}
                </TableCell>
                <TableCell>{renderBadgeConfianca(item.confianca)}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    aria-label={`Memória de cálculo de ${item.material}`}
                    title={`Memória de cálculo de ${item.material}`}
                    aria-expanded={expandida}
                    aria-controls={expandida ? painelId : undefined}
                    onClick={() =>
                      setLinhaExpandidaIndex(expandida ? null : index)
                    }
                    className="inline-flex size-10 items-center justify-center rounded-md hover:bg-muted print:hidden"
                  >
                    <Icon
                      name={expandida ? "expand_less" : "expand_more"}
                      size={20}
                      className="text-muted-foreground"
                    />
                  </button>
                </TableCell>
              </TableRow>
              {expandida ? (
                <TableRow id={painelId} className="hover:bg-transparent">
                  <TableCell
                    colSpan={7}
                    className="whitespace-normal bg-muted/20 p-2 sm:p-3"
                  >
                    <PainelMemoriaCalculo item={item} />
                  </TableCell>
                </TableRow>
              ) : null}
            </Fragment>
          );
        })}
      </TableBody>
    </Table>
  );
}

export { MaterialsTable };
