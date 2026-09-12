import { describe, expect, it } from "vitest";
import {
  gabaritoSchema,
  GabaritoInvalidoError,
  lerGabarito,
} from "./gabarito";

const GABARITO_VALIDO = {
  projeto: "Casa Modelo A",
  ambientes: [
    {
      nome: "Sala de Estar",
      area_m2: 24.5,
      tipo_acabamento_informado: "Porcelanato 60x60",
    },
  ],
  resultado: {
    areaTotalM2: 24.5,
    areaComPerdaM2: 26.95,
    itens: [
      {
        material: "Porcelanato 60x60",
        unidade: "m²",
        quantidade: 26.95,
      },
    ],
  },
  indices_do_profissional: {
    percentual_perda: 0.1,
    consumo_argamassa_kg_m2: 5.0,
    consumo_rejunte_kg_m2: 0.4,
    observacao: "Índices conforme memorial descritivo",
  },
};

describe("gabaritoSchema e lerGabarito", () => {
  it("interpreta com sucesso um gabarito válido completo", () => {
    const jsonStr = JSON.stringify(GABARITO_VALIDO);
    const resultado = lerGabarito("dataset/projeto-1/gabarito.json", jsonStr);

    expect(resultado.projeto).toBe("Casa Modelo A");
    expect(resultado.ambientes).toHaveLength(1);
    expect(resultado.resultado.itens).toHaveLength(1);
    expect(resultado.indices_do_profissional.percentual_perda).toBe(0.1);
  });

  it("permite gabarito válido sem observação nos índices do profissional", () => {
    const semObservacao = {
      ...GABARITO_VALIDO,
      indices_do_profissional: {
        percentual_perda: 0.05,
        consumo_argamassa_kg_m2: 4.5,
        consumo_rejunte_kg_m2: 0.3,
      },
    };
    const parsed = gabaritoSchema.parse(semObservacao);
    expect(parsed.indices_do_profissional.observacao).toBeUndefined();
  });

  it("lança GabaritoInvalidoError quando o JSON é sintaticamente inválido", () => {
    expect(() => {
      lerGabarito("caminho/invalido.json", "{ malformed json ");
    }).toThrow(GabaritoInvalidoError);

    try {
      lerGabarito("caminho/invalido.json", "{ malformed json ");
    } catch (err) {
      expect(err).toBeInstanceOf(GabaritoInvalidoError);
      const erroGabarito = err as GabaritoInvalidoError;
      expect(erroGabarito.name).toBe("GabaritoInvalidoError");
      expect(erroGabarito.caminho).toBe("caminho/invalido.json");
      expect(erroGabarito.detalhe).toBeTruthy();
      expect(erroGabarito.message).toContain("Gabarito inválido em caminho/invalido.json");
    }
  });

  it("lança GabaritoInvalidoError quando faltam campos obrigatórios no esquema", () => {
    const invalido = {
      projeto: "Projeto Incompleto",
    };

    expect(() => {
      lerGabarito("caminho/incompleto.json", JSON.stringify(invalido));
    }).toThrow(GabaritoInvalidoError);

    try {
      lerGabarito("caminho/incompleto.json", JSON.stringify(invalido));
    } catch (err) {
      const erroGabarito = err as GabaritoInvalidoError;
      expect(erroGabarito.detalhe).toContain("ambientes");
      expect(erroGabarito.detalhe).toContain("resultado");
      expect(erroGabarito.detalhe).toContain("indices_do_profissional");
    }
  });

  it("rejeita gabarito com array de ambientes vazio", () => {
    const semAmbientes = {
      ...GABARITO_VALIDO,
      ambientes: [],
    };

    expect(() => {
      lerGabarito("caminho/sem-ambientes.json", JSON.stringify(semAmbientes));
    }).toThrow(GabaritoInvalidoError);
  });

  it("rejeita percentual de perda fora do intervalo [0, 1]", () => {
    const perdaInvalida = {
      ...GABARITO_VALIDO,
      indices_do_profissional: {
        ...GABARITO_VALIDO.indices_do_profissional,
        percentual_perda: 1.5,
      },
    };

    expect(() => {
      lerGabarito("caminho/perda-invalida.json", JSON.stringify(perdaInvalida));
    }).toThrow(GabaritoInvalidoError);

    const perdaNegativa = {
      ...GABARITO_VALIDO,
      indices_do_profissional: {
        ...GABARITO_VALIDO.indices_do_profissional,
        percentual_perda: -0.1,
      },
    };

    expect(() => {
      lerGabarito("caminho/perda-negativa.json", JSON.stringify(perdaNegativa));
    }).toThrow(GabaritoInvalidoError);
  });

  it("rejeita quantidades e consumos negativos", () => {
    const consumoNegativo = {
      ...GABARITO_VALIDO,
      indices_do_profissional: {
        ...GABARITO_VALIDO.indices_do_profissional,
        consumo_argamassa_kg_m2: -2.0,
      },
    };

    expect(() => {
      lerGabarito("caminho/consumo-negativo.json", JSON.stringify(consumoNegativo));
    }).toThrow(GabaritoInvalidoError);

    const itemNegativo = {
      ...GABARITO_VALIDO,
      resultado: {
        ...GABARITO_VALIDO.resultado,
        itens: [
          {
            material: "Piso",
            unidade: "m²",
            quantidade: -10,
          },
        ],
      },
    };

    expect(() => {
      lerGabarito("caminho/item-negativo.json", JSON.stringify(itemNegativo));
    }).toThrow(GabaritoInvalidoError);
  });
});
