import { describe, expect, it } from "vitest";
import { calcularAlvenariaBlocos } from "./alvenaria";
import { calcularAlvenariaVedacao } from "./paredes";

const ambientes = [
  { nome: "Sala", area_m2: 25, pagina_origem: 1 },
  { nome: "Quarto", area_m2: 25, pagina_origem: 1 },
];

describe("alvenaria medida a partir de paredes físicas únicas", () => {
  it("não transforma perímetros de cômodos adjacentes em alvenaria", () => {
    expect(calcularAlvenariaBlocos(ambientes)).toEqual([]);
    const pendentes = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "integral",
      { exigirItensZeradosSeVazio: true },
    );
    expect(pendentes).toHaveLength(3);
    expect(pendentes.every((item) => item.quantidade === 0)).toBe(true);
    expect(pendentes[0].memoria).toContain("paredes compartilhadas");
  });

  it("usa área líquida informada e mantém projeto e compra independentes do regime", () => {
    const opcoes = { areaAlvenariaInformadaM2: 87.5 };
    const compra = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "integral",
      opcoes,
    );
    const oficial = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      undefined,
      2,
      "sinapi_oficial",
      "integral",
      opcoes,
    );
    expect(compra).toHaveLength(3);
    expect(compra[0].quantidadeProjeto).toBe(87.5);
    expect(compra[0].quantidadeCompra).toBe(94.5);
    expect(compra[0].quantidade).toBe(94.5);
    expect(oficial[0].quantidade).toBe(87.5);
    expect(oficial[0].quantidadeCompra).toBe(94.5);
    expect(oficial[0].memoriaEstruturada?.origem.classeDado).toBe(
      "informado_usuario",
    );
    expect(compra[1].quantidadeProjeto).toBe(2187.5);
    expect(compra[2].quantidadeProjeto).toBe(1.3125);
  });

  it("rejeita medições não finitas e respeita margem global zero", () => {
    expect(
      calcularAlvenariaBlocos(
        ambientes,
        2.5,
        undefined,
        undefined,
        2,
        "compra_canteiro",
        "integral",
        { areaAlvenariaInformadaM2: Number.NaN },
      ),
    ).toEqual([]);
    const itens = calcularAlvenariaBlocos(
      ambientes,
      2.5,
      undefined,
      0,
      2,
      "compra_canteiro",
      "integral",
      { areaAlvenariaInformadaM2: 20 },
    );
    expect(
      itens.every((item) => item.quantidadeProjeto === item.quantidadeCompra),
    ).toBe(true);
  });

  it("não deixa a API antiga gerar área física a partir do perímetro dos cômodos", () => {
    const ausente = calcularAlvenariaVedacao(ambientes);
    expect(ausente.quantidade).toBe(0);
    const informado = calcularAlvenariaVedacao(
      ambientes,
      2.5,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "integral",
      87.5,
    );
    expect(informado.quantidadeProjeto).toBe(87.5);
  });
});
