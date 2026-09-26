// @vitest-environment happy-dom
import { describe, expect, it, beforeEach } from "vitest";
import {
  ALL_SCOPE_ITEM_IDS,
  SCOPE_ITEMS,
  TEMPLATE_PRESETS,
  agruparItensPorCategoria,
  encontrarPresetCorrespondente,
} from "./presets";
import {
  carregarPresetsUsuario,
  excluirPresetUsuario,
  obterEscopoAtivoIdSalvo,
  obterTodosOsPresets,
  salvarEscopoAtivoId,
  salvarPresetUsuario,
} from "./storage";

describe("Catálogo de Escopo e Modelos Prontos", () => {
  it("contém todos os itens previstos nas categorias esperadas", () => {
    expect(SCOPE_ITEMS.length).toBe(13);
    expect(ALL_SCOPE_ITEM_IDS).toEqual([
      "piso",
      "argamassa",
      "rejunte",
      "impermeabilizacao",
      "rodape",
      "emboco_reboco",
      "pintura",
      "revestimento_parede",
      "fachada",
      "alvenaria",
      "estrutura",
      "eletrica",
      "hidrossanitario",
    ]);
  });

  it("agrupa itens por categoria corretamente", () => {
    const grupos = agruparItensPorCategoria();
    expect(grupos.has("Pisos & Pavimentação")).toBe(true);
    expect(grupos.has("Rodapés & Acabamentos")).toBe(true);
    expect(grupos.has("Paredes & Revestimentos")).toBe(true);
    expect(grupos.has("Estrutural")).toBe(true);
    expect(grupos.has("Elétrica")).toBe(true);
    expect(grupos.has("Hidrossanitário")).toBe(true);

    const pisos = grupos.get("Pisos & Pavimentação");
    expect(pisos?.length).toBe(4);
    const paredes = grupos.get("Paredes & Revestimentos");
    expect(paredes?.length).toBe(5);
  });

  it("identifica preset correspondente para uma lista idêntica de itens", () => {
    const padrao = encontrarPresetCorrespondente(
      [
        "piso",
        "argamassa",
        "rejunte",
        "impermeabilizacao",
        "rodape",
        "emboco_reboco",
        "pintura",
        "revestimento_parede",
        "alvenaria",
      ],
      TEMPLATE_PRESETS,
    );
    expect(padrao?.id).toBe("padrao-completo");

    const pisosRodapes = encontrarPresetCorrespondente(
      ["rodape", "piso", "rejunte", "argamassa"], // ordem diferente
      TEMPLATE_PRESETS,
    );
    expect(pisosRodapes?.id).toBe("pisos-rodapes");

    const custom = encontrarPresetCorrespondente(["piso"], TEMPLATE_PRESETS);
    expect(custom).toBeNull();
  });
});

describe("Persistência de Presets no LocalStorage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("retorna lista vazia quando não há presets no storage", () => {
    expect(carregarPresetsUsuario()).toEqual([]);
  });

  it("salva e recupera preset personalizado do usuário", () => {
    const salvo = salvarPresetUsuario("Meu Apartamento", ["piso", "rodape"]);
    expect(salvo.name).toBe("Meu Apartamento");
    expect(salvo.itemIds).toEqual(["piso", "rodape"]);

    const carregados = carregarPresetsUsuario();
    expect(carregados.length).toBe(1);
    expect(carregados[0].name).toBe("Meu Apartamento");
  });

  it("rejeita criação com nome vazio ou sem itens", () => {
    expect(() => salvarPresetUsuario("   ", ["piso"])).toThrow(
      "O nome do preset não pode ser vazio.",
    );
    expect(() => salvarPresetUsuario("Válido", [])).toThrow(
      "Selecione ao menos um item para o preset.",
    );
  });

  it("exclui preset personalizado pelo ID", () => {
    const p1 = salvarPresetUsuario("Preset 1", ["piso"]);
    const p2 = salvarPresetUsuario("Preset 2", ["argamassa"]);

    expect(carregarPresetsUsuario().length).toBe(2);

    const restantes = excluirPresetUsuario(p1.id);
    expect(restantes.length).toBe(1);
    expect(restantes[0].id).toBe(p2.id);
  });

  it("retorna modelos embutidos combinados com os presets do usuário", () => {
    salvarPresetUsuario("Preset Novo", ["pintura"]);
    const todos = obterTodosOsPresets();
    expect(todos.length).toBe(TEMPLATE_PRESETS.length + 1);
    expect(todos.some((p) => p.name === "Preset Novo")).toBe(true);
  });

  it("persiste e recupera ID de escopo ativo", () => {
    salvarEscopoAtivoId("pisos-rodapes");
    expect(obterEscopoAtivoIdSalvo()).toBe("pisos-rodapes");
  });
});
