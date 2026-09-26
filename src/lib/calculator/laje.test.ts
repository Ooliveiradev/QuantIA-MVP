import { describe, expect, it } from "vitest";
import { calcularLajeTrelicada } from "./laje";
import { calcularQuantitativos } from "./calculator";
import { CODIGOS_PREMISSA_ESTRUTURAL } from "./premissas-estrutura";

describe("laje treliçada como premissa confirmada", () => {
  it("aceita área confirmada mesmo sem ambientes arquitetônicos", () => {
    const itens = calcularLajeTrelicada([], { areaLajeConfirmadaM2: 20 });
    expect(itens).toHaveLength(3);
    expect(itens.map((item) => item.quantidadeProjeto)).toEqual([20, 1, 19.4]);
    expect(itens.map((item) => item.memoriaEstruturada?.composicao?.codigo)).toEqual([
      CODIGOS_PREMISSA_ESTRUTURAL.laje,
      CODIGOS_PREMISSA_ESTRUTURAL.concretoCapa,
      CODIGOS_PREMISSA_ESTRUTURAL.malhaQ61,
    ]);
    expect(itens.every((item) => item.confianca === "baixa")).toBe(true);
    expect(itens[0].memoriaEstruturada?.origem.classeDado).toBe("informado_usuario");
    expect(itens[0].memoriaEstruturada?.origem.paginas).toEqual([]);
    expect(itens[0].memoria).toContain("área confirmada pelo usuário");
  });

  it("calcula laje independentemente da confirmação de vigas e pilares", () => {
    const resultado = calcularQuantitativos([], {
      scopeItemIds: ["estrutura"],
      premissasEstruturais: { estimativaEstrutura: false, areaLajeTrelicadaM2: 12 },
    });
    expect(resultado.itens).toHaveLength(3);
    expect(resultado.itens[0].quantidadeProjeto).toBe(12);
  });

  it("aplica coeficientes próprios à área do kit, espessura e consumo de malha", () => {
    const itens = calcularLajeTrelicada([], {
      areaLajeConfirmadaM2: 20,
      filtroResolucao: { parametrosProprios: [
        { codigoComposicao: CODIGOS_PREMISSA_ESTRUTURAL.laje, coeficienteConsumo: 1.1 },
        { codigoComposicao: CODIGOS_PREMISSA_ESTRUTURAL.concretoCapa, coeficienteConsumo: 0.06 },
        { codigoComposicao: CODIGOS_PREMISSA_ESTRUTURAL.malhaQ61, coeficienteConsumo: 1.2 },
      ] },
    });
    expect(itens.map((item) => item.quantidadeProjeto)).toEqual([22, 1.2, 24]);
  });

  it("não duplica concreto se volume estrutural global já foi lido", () => {
    const resultado = calcularQuantitativos([], {
      scopeItemIds: ["estrutura"],
      multiDocumento: {
        documentosProcessados: [], divergencias: [],
        estrutural: {
          volumeConcretoTotalM3: 10, taxaAcoKgM3: null, massaTotalAcoKg: null,
          areaFormasM2: null, classeConcretoFck: "C30", elementos: [],
        },
      },
      premissasEstruturais: { estimativaEstrutura: false, areaLajeTrelicadaM2: 20 },
    });
    expect(resultado.itens.filter((item) => item.material.includes("Concreto Usinado"))).toHaveLength(1);
    expect(resultado.itens.some((item) => item.material.includes("Laje Pré-Moldada"))).toBe(true);
    expect(resultado.itens.some((item) => item.material.includes("Malha de Aço"))).toBe(true);
  });
});
