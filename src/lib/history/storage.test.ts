// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import {
  getHistoricoSnapshot,
  limparHistorico,
  removerDoHistorico,
  salvarNoHistorico,
} from "./storage";

describe("Histórico Local de Projetos (storage.ts)", () => {
  beforeEach(() => {
    localStorage.clear();
    limparHistorico();
  });

  it("inicia com histórico vazio", () => {
    expect(getHistoricoSnapshot()).toEqual([]);
  });

  it("salva um novo item no histórico com timestamp e id", () => {
    const item = salvarNoHistorico({
      fileName: "Casa 01.pdf",
      areaTotalM2: 100,
      ambientesCount: 5,
      resultado: { areaTotalM2: 100, areaComPerdaM2: 108, itens: [] },
      ambientes: [],
      inconsistencias: [],
    });

    expect(item.id).toBeDefined();
    expect(item.timestamp).toBeDefined();
    expect(getHistoricoSnapshot().length).toBe(1);
    expect(getHistoricoSnapshot()[0].fileName).toBe("Casa 01.pdf");
  });

  it("remove itens pelo id e suporta limpeza completa", () => {
    const item1 = salvarNoHistorico({
      fileName: "Casa 01.pdf",
      areaTotalM2: 100,
      ambientesCount: 5,
      resultado: { areaTotalM2: 100, areaComPerdaM2: 108, itens: [] },
      ambientes: [],
      inconsistencias: [],
    });

    const item2 = salvarNoHistorico({
      fileName: "Apto 02.pdf",
      areaTotalM2: 60,
      ambientesCount: 3,
      resultado: { areaTotalM2: 60, areaComPerdaM2: 64.8, itens: [] },
      ambientes: [],
      inconsistencias: [],
    });

    expect(getHistoricoSnapshot().length).toBe(2);

    removerDoHistorico(item1.id);
    expect(getHistoricoSnapshot().length).toBe(1);
    expect(getHistoricoSnapshot()[0].id).toBe(item2.id);

    limparHistorico();
    expect(getHistoricoSnapshot().length).toBe(0);
  });
});
