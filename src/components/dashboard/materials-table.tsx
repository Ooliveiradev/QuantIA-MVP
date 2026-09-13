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
import type { ItemCalculo } from "@/types/calculo";

type MaterialsTableProps = {
  itens: ItemCalculo[];
};

function renderBadgeConfianca(confianca?: import("@/types/extraction").NivelConfianca) {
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
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Alta
        </span>
      );
  }
}

function isItemDerivado(item: ItemCalculo): boolean {
  return (
    item.unidade === "m" ||
    item.material === "Emboço e Reboco Interno" ||
    item.material.startsWith("Pintura Acrílica")
  );
}

/**
 * Tabela quantitativa de materiais com linha expansível exibindo a memória
 * de cálculo e indicador de confiança ponta a ponta (Epic #5, issues #34, #35 e #83).
 */
function MaterialsTable({ itens }: MaterialsTableProps) {
  const [linhaExpandidaIndex, setLinhaExpandidaIndex] = useState<
    number | null
  >(null);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Material</TableHead>
          <TableHead className="text-right">Quantidade Total</TableHead>
          <TableHead>Unidade</TableHead>
          <TableHead>Confiança</TableHead>
          <TableHead className="w-10">
            <span className="sr-only">Memória de cálculo</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {itens.map((item, index) => {
          const expandida = linhaExpandidaIndex === index;
          const painelId = `memoria-calculo-${index}`;

          return (
            <Fragment key={item.material}>
              <TableRow
                role="button"
                tabIndex={0}
                aria-expanded={expandida}
                aria-controls={painelId}
                className="cursor-pointer select-none"
                onClick={() =>
                  setLinhaExpandidaIndex(expandida ? null : index)
                }
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  setLinhaExpandidaIndex(expandida ? null : index);
                }}
              >
                <TableCell className="font-medium text-foreground">
                  <div className="flex items-center gap-2">
                    <span>{item.material}</span>
                    {isItemDerivado(item) ? (
                      <span
                        aria-hidden="true"
                        className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground uppercase tracking-wider"
                      >
                        Derivado
                      </span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatarNumeroPtBr(item.quantidade)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {item.unidade}
                </TableCell>
                <TableCell>
                  {renderBadgeConfianca(item.confianca)}
                </TableCell>
                <TableCell>
                  <Icon
                    name={expandida ? "expand_less" : "expand_more"}
                    size={20}
                    className="text-muted-foreground"
                  />
                </TableCell>
              </TableRow>
              {expandida ? (
                <TableRow id={painelId} className="hover:bg-transparent">
                  <TableCell
                    colSpan={5}
                    className="whitespace-normal bg-muted/30 text-sm text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      Memória de cálculo:{" "}
                    </span>
                    {item.memoria}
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
