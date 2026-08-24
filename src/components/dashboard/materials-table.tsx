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

/**
 * Tabela quantitativa de materiais com linha expansível exibindo a memória
 * de cálculo (Epic #5, issues #34 e #35).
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
                  {item.material}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatarNumeroPtBr(item.quantidade)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {item.unidade}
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
                    colSpan={4}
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
