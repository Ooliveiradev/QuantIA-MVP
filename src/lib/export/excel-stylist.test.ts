import { describe, expect, it } from "vitest";
import {
  calcularLargurasColunas,
  criarCabecalhoTabela,
  criarLinhaDado,
  criarLinhaTotal,
  obterPaleta,
} from "./excel-stylist";

describe("Estilista Excel (excel-stylist.ts)", () => {
  it("retorna a paleta de cores correspondente ao tema", () => {
    const paletaNavy = obterPaleta("navy");
    expect(paletaNavy.primaryHeader).toBe("#0F172A");

    const paletaEmerald = obterPaleta("emerald");
    expect(paletaEmerald.primaryHeader).toBe("#064E3B");

    const paletaGraphite = obterPaleta("graphite");
    expect(paletaGraphite.primaryHeader).toBe("#18181B");

    // Fallback padrão
    const paletaPadrao = obterPaleta(undefined);
    expect(paletaPadrao.primaryHeader).toBe("#0F172A");
  });

  it("calcula larguras de colunas ignorando células com columnSpan > 1", () => {
    const rows = [
      [
        { value: "Título Gigante Ocupando Todo o Cabeçalho", columnSpan: 3 },
        { value: "" },
        { value: "" },
      ],
      [
        { value: "Curto" },
        { value: "Texto Médio de Coluna" },
        { value: 12345.67 },
      ],
    ];

    const colunas = calcularLargurasColunas(rows, 10, 50);

    expect(colunas.length).toBe(3);
    // Coluna 0 não deve herdar o comprimento do título com columnSpan
    expect(colunas[0].width).toBeLessThan(30);
    expect(colunas[1].width).toBeGreaterThanOrEqual(15);
  });

  it("monta cabeçalho de tabela com cores de fundo e texto", () => {
    const titulos = [
      { titulo: "Material", align: "left" as const },
      { titulo: "Quantidade", align: "right" as const },
    ];

    const row = criarCabecalhoTabela(titulos, "emerald");

    expect(row[0]?.value).toBe("Material");
    expect(row[0]?.backgroundColor).toBe("#064E3B");
    expect(row[0]?.textColor).toBe("#FFFFFF");
    expect(row[0]?.fontWeight).toBe("bold");
    expect(row[1]?.align).toBe("right");
  });

  it("aplica zebra striping alternado nas linhas de dados", () => {
    const celulas = [{ value: "Dado 1" }, { value: 100 }];

    const linha0 = criarLinhaDado(celulas, 0, "navy");
    const linha1 = criarLinhaDado(celulas, 1, "navy");

    expect(linha0[0]?.backgroundColor).toBe("#FFFFFF");
    expect(linha1[0]?.backgroundColor).toBe("#F8FAFC");
  });

  it("monta linha de total com estilo duplo contábil", () => {
    const celulas = [{ value: "Total" }, { value: 500 }];
    const row = criarLinhaTotal(celulas, "graphite");

    expect(row[0]?.fontWeight).toBe("bold");
    expect(row[0]?.bottomBorderStyle).toBe("double");
  });
});
