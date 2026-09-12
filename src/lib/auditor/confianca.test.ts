import { describe, expect, it } from "vitest";
import {
  avaliarConfiancaAmbiente,
  calcularConfiancaAmbiente,
  combinarConfiancas,
} from "./confianca";

describe("Motor Determinístico de Confiança (Issue #95)", () => {
  it("atribui confiança alta para ambiente com nome e área positiva", () => {
    const res = avaliarConfiancaAmbiente({
      nome: "Dormitório 01",
      area_m2: 12.5,
      pagina_origem: 1,
    });
    expect(res.nivel).toBe("alta");
    expect(res.justificativa).toContain("Pág. 1");
    expect(
      calcularConfiancaAmbiente({
        nome: "Dormitório 01",
        area_m2: 12.5,
      }),
    ).toBe("alta");
  });

  it("atribui confiança média para ambiente com área ausente (null)", () => {
    const res = avaliarConfiancaAmbiente({
      nome: "Despensa",
      area_m2: null,
    });
    expect(res.nivel).toBe("media");
    expect(res.justificativa).toContain("área ausente ou zerada");
  });

  it("atribui confiança média para ambiente com área zerada", () => {
    const res = avaliarConfiancaAmbiente({
      nome: "Hall",
      area_m2: 0,
    });
    expect(res.nivel).toBe("media");
  });

  it("atribui confiança baixa para nome não identificado ou anômalo", () => {
    expect(
      calcularConfiancaAmbiente({
        nome: "Ambiente não identificado",
        area_m2: 10,
      }),
    ).toBe("baixa");

    expect(
      calcularConfiancaAmbiente({
        nome: "",
        area_m2: 10,
      }),
    ).toBe("baixa");

    expect(
      calcularConfiancaAmbiente({
        nome: "Desconhecido",
        area_m2: 10,
      }),
    ).toBe("baixa");
  });

  it("atribui confiança baixa para área negativa", () => {
    const res = avaliarConfiancaAmbiente({
      nome: "Quarto",
      area_m2: -5,
    });
    expect(res.nivel).toBe("baixa");
    expect(res.justificativa).toContain("Área negativa");
  });

  describe("combinarConfiancas", () => {
    it("adota o nível mais conservador (baixa se houver alguma baixa)", () => {
      expect(combinarConfiancas(["alta", "alta", "baixa"])).toBe("baixa");
    });

    it("adota media se houver media e nenhuma baixa", () => {
      expect(combinarConfiancas(["alta", "media", "alta"])).toBe("media");
    });

    it("adota alta se todas forem altas", () => {
      expect(combinarConfiancas(["alta", "alta", "alta"])).toBe("alta");
    });

    it("retorna media se a lista for vazia", () => {
      expect(combinarConfiancas([])).toBe("media");
    });
  });
});
