import { describe, expect, it } from "vitest";
import { calcularEstruturaParametrica, estimarComprimentoVigasCintamento } from "./estrutura";
import { calcularQuantitativos } from "./calculator";
import { CODIGOS_PREMISSA_ESTRUTURAL } from "./premissas-estrutura";
import type { Ambiente } from "@/types/extraction";
import type { AmbienteEstrutura } from "./estrutura";

const ambientesEstrutura: (Ambiente & AmbienteEstrutura)[] = [
  { nome: "Quarto", area_m2: 16, tipo_acabamento_informado: null, confianca: "alta" },
  { nome: "Banheiro", area_m2: 4, tipo_acabamento_informado: null, confianca: "alta" },
];
const ambientes: Ambiente[] = ambientesEstrutura;

describe("estrutura paramétrica preliminar", () => {
  it("não infere estrutura de áreas arquitetônicas sem confirmação", () => {
    const resultado = calcularQuantitativos(ambientes, { scopeItemIds: ["estrutura"] });
    expect(resultado.itens).toEqual([]);
  });

  it("gera hipóteses de baixa confiança e identificadores internos após confirmação", () => {
    const resultado = calcularQuantitativos(ambientes, {
      scopeItemIds: ["estrutura"],
      premissasEstruturais: { estimativaEstrutura: true },
    });
    expect(resultado.itens).toHaveLength(6);
    expect(resultado.itens.every((item) => item.confianca === "baixa")).toBe(true);
    expect(resultado.itens.map((item) => item.memoriaEstruturada?.composicao?.codigo)).toEqual([
      CODIGOS_PREMISSA_ESTRUTURAL.concreto,
      undefined,
      undefined,
      CODIGOS_PREMISSA_ESTRUTURAL.acoCA50,
      CODIGOS_PREMISSA_ESTRUTURAL.acoCA60,
      CODIGOS_PREMISSA_ESTRUTURAL.formas,
    ]);
    expect(resultado.itens[0].quantidadeProjeto).toBe(1.04);
    expect(resultado.itens[3].quantidadeProjeto).toBe(72.8);
  });

  it("não confunde áreas de pavimentos distintos no comprimento de vigas", () => {
    const umPavimento = estimarComprimentoVigasCintamento([
      { nome: "A", area_m2: 16 }, { nome: "B", area_m2: 16 },
    ]);
    const doisPavimentos = estimarComprimentoVigasCintamento([
      { nome: "A", area_m2: 16, pavimento: "térreo" },
      { nome: "B", area_m2: 16, pavimento: "superior" },
    ]);
    expect(doisPavimentos.comprimentoTotalM).toBe(32);
    expect(umPavimento.comprimentoTotalM).toBeLessThan(32);
  });

  it("usa o volume medido para aço e preserva cada grandeza lida sem duplicação", () => {
    const parcial = calcularQuantitativos(ambientes, {
      scopeItemIds: ["estrutura"],
      multiDocumento: {
        documentosProcessados: [], divergencias: [],
        estrutural: {
          volumeConcretoTotalM3: 10, taxaAcoKgM3: null, massaTotalAcoKg: null,
          areaFormasM2: null, classeConcretoFck: "C30", elementos: [],
        },
      },
      premissasEstruturais: { estimativaEstrutura: true },
    });
    expect(parcial.itens.filter((item) => item.material.includes("Concreto Usinado"))).toHaveLength(1);
    expect(parcial.itens.find((item) => item.material.includes("Aço CA-50"))?.quantidadeProjeto).toBe(700);
    expect(parcial.itens.some((item) => item.material.includes("Fôrmas"))).toBe(true);
  });

  it("parâmetros próprios alteram efetivamente quantidade e perdas", () => {
    const [base] = calcularEstruturaParametrica(ambientesEstrutura, 2.7);
    const [custom] = calcularEstruturaParametrica(ambientesEstrutura, 2.7, undefined, {
      filtroResolucao: { parametrosProprios: [{
        codigoComposicao: CODIGOS_PREMISSA_ESTRUTURAL.concreto,
        coeficienteConsumo: 2, margemPerda: 0.2,
      }] },
    });
    expect(custom.quantidadeProjeto).toBe((base.quantidadeProjeto ?? 0) * 2);
    expect(custom.quantidadeCompra).toBeCloseTo((custom.quantidadeProjeto ?? 0) * 1.2, 2);
    expect(custom.memoriaEstruturada?.composicao?.fonte).toBe("Premissa própria do usuário");
  });
});
