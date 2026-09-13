import type {
  Cell,
  CellObject,
  Row,
} from "write-excel-file/browser";
import { PALETAS_TEMA, type TemaPaleta } from "./agent";
import type { TemaExportacao } from "./types";

export function obterPaleta(tema?: TemaExportacao): TemaPaleta {
  return PALETAS_TEMA[tema ?? "navy"];
}

/**
 * Normaliza qualquer formato de célula (primitivo, nulo ou objeto) em CellObject.
 */
export function normalizarCelula(cell: Cell): CellObject {
  if (cell === null || cell === undefined) {
    return { value: "" };
  }
  if (
    typeof cell === "object" &&
    ("value" in cell || "type" in cell || "format" in cell)
  ) {
    return cell as CellObject;
  }
  return { value: cell as string | number | boolean | Date };
}

/**
 * Calcula a largura ideal de cada coluna evitando corte de texto e células "###",
 * desconsiderando linhas com columnSpan para não inflar a primeira coluna.
 */
export function calcularLargurasColunas(
  rows: Row[],
  minWidth = 12,
  maxWidth = 60,
): { width: number }[] {
  const maxColunas = rows.reduce(
    (max, row) => Math.max(max, row ? row.length : 0),
    0,
  );

  const larguras: number[] = Array(maxColunas).fill(minWidth);

  for (const row of rows) {
    if (!row) continue;
    for (let c = 0; c < row.length; c++) {
      const rawCell = row[c];
      if (rawCell === null || rawCell === undefined) continue;

      const cell = normalizarCelula(rawCell);

      // Se a célula ocupa múltiplas colunas (banner/título), não infla a coluna individual
      if (cell.columnSpan && cell.columnSpan > 1) {
        continue;
      }

      let len = 0;
      if (typeof cell.value === "string") {
        const linhas = cell.value.split("\n");
        len = Math.max(...linhas.map((l: string) => l.length));
      } else if (typeof cell.value === "number") {
        len = cell.value.toString().length + 5; // margem para pontuação e decimais
      } else if (cell.value) {
        len = String(cell.value).length;
      }

      const larguraEstimada = Math.ceil(len * 1.2) + 3;
      if (larguraEstimada > larguras[c]) {
        larguras[c] = Math.min(maxWidth, Math.max(minWidth, larguraEstimada));
      }
    }
  }

  return larguras.map((w) => ({ width: w }));
}

/**
 * Monta cabeçalho de tabela estilizado de alto contraste e legibilidade.
 */
export function criarCabecalhoTabela(
  titulos: Array<{
    titulo: string;
    align?: "left" | "center" | "right";
  }>,
  tema?: TemaExportacao,
): CellObject[] {
  const paleta = obterPaleta(tema);

  return titulos.map((item) => ({
    value: item.titulo,
    fontWeight: "bold",
    fontSize: 11,
    height: 26,
    align: item.align ?? "left",
    alignVertical: "center",
    textColor: paleta.primaryHeaderText,
    backgroundColor: paleta.primaryHeader,
    borderColor: paleta.primaryHeader,
    borderStyle: "thin",
  }));
}

/**
 * Aplica linhas zebradas, bordas suaves e alinhamento vertical padrão.
 */
export function criarLinhaDado(
  celulas: Cell[],
  indexLinha: number,
  tema?: TemaExportacao,
): CellObject[] {
  const paleta = obterPaleta(tema);
  const isZebra = indexLinha % 2 === 1;
  const bg = isZebra ? paleta.zebraLight : "#FFFFFF";

  return celulas.map((rawCell) => {
    const c = normalizarCelula(rawCell);
    return {
      ...c,
      backgroundColor: c.backgroundColor ?? bg,
      borderColor: c.borderColor ?? paleta.borderColor,
      borderStyle: c.borderStyle ?? "thin",
      alignVertical: c.alignVertical ?? "center",
      fontSize: c.fontSize ?? 10,
    };
  });
}

/**
 * Linha de total com destaque visual e borda dupla de encerramento contábil.
 */
export function criarLinhaTotal(
  celulas: Cell[],
  tema?: TemaExportacao,
): CellObject[] {
  const paleta = obterPaleta(tema);

  return celulas.map((rawCell) => {
    const c = normalizarCelula(rawCell);
    return {
      ...c,
      fontWeight: "bold",
      fontSize: 11,
      height: 24,
      backgroundColor: c.backgroundColor ?? paleta.totalRowBg,
      alignVertical: "center",
      topBorderStyle: "thin",
      topBorderColor: paleta.borderColor,
      bottomBorderStyle: "double",
      bottomBorderColor: paleta.subHeader,
    };
  });
}
