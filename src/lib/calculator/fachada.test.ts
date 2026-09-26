import { describe, expect, it } from "vitest";
import { calcularFachadaExterna } from "./fachada";

const ambientes = [
  { nome: "Sala", area_m2: 25, pagina_origem: 1 },
  { nome: "Varanda", area_m2: 16, pagina_origem: 2 },
];

describe("fachada externa medida", () => {
  it("não deriva a envoltória externa do nome dos cômodos", () => {
    expect(calcularFachadaExterna(ambientes)).toEqual([]);
    const pendentes = calcularFachadaExterna(
      ambientes,
      2.7,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "integral",
      { exigirItensZeradosSeVazio: true },
    );
    expect(pendentes).toHaveLength(3);
    expect(pendentes[0].quantidade).toBe(0);
    expect(pendentes[0].memoria).toContain("envoltória");
  });

  it("calcula chapisco, emboço e pintura da área líquida externa informada", () => {
    const opcoes = { areaFachadaInformadaM2: 48 };
    const compra = calcularFachadaExterna(
      ambientes,
      2.7,
      undefined,
      undefined,
      2,
      "compra_canteiro",
      "integral",
      opcoes,
    );
    const oficial = calcularFachadaExterna(
      ambientes,
      2.7,
      undefined,
      undefined,
      2,
      "sinapi_oficial",
      "integral",
      opcoes,
    );
    expect(compra).toHaveLength(3);
    expect(
      compra.every(
        (item) =>
          item.quantidadeProjeto === 48 && item.quantidadeCompra === 52.8,
      ),
    ).toBe(true);
    expect(
      oficial.every(
        (item) => item.quantidade === 48 && item.quantidadeCompra === 52.8,
      ),
    ).toBe(true);
    expect(compra[0].memoriaEstruturada?.origem.classeDado).toBe(
      "informado_usuario",
    );
    expect(compra[0].memoria).toContain("vãos já descontados");
  });

  it("aceita área explicitamente informada mesmo sem ambiente chamado externo", () => {
    const itens = calcularFachadaExterna(
      [{ nome: "Casa", area_m2: 80 }],
      2.7,
      undefined,
      0,
      1,
      "compra_canteiro",
      "integral",
      { areaFachadaInformadaM2: 60 },
    );
    expect(itens[0].quantidade).toBe(60);
  });
});
