import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import { auditarAmbientes } from "@/lib/auditor/auditor";

function ambiente(nome: string, area_m2: number | null): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado: null };
}

describe("auditarAmbientes", () => {
  it("não gera inconsistências quando todos os ambientes têm área", () => {
    const inconsistencias = auditarAmbientes([
      ambiente("Sala", 24),
      ambiente("Quarto", 12),
    ]);

    expect(inconsistencias).toEqual([]);
  });

  it("detecta ambiente com área ausente (null)", () => {
    const inconsistencias = auditarAmbientes([
      ambiente("Sala", 24),
      ambiente("Banheiro", null),
    ]);

    expect(inconsistencias).toEqual([
      {
        tipo: "AREA_AUSENTE",
        ambiente: "Banheiro",
        mensagem:
          '"Banheiro" foi identificado na planta, mas não tem área extraída. Verifique a planta original.',
      },
    ]);
  });

  it("lista todos os ambientes com área ausente, na ordem em que aparecem", () => {
    const inconsistencias = auditarAmbientes([
      ambiente("Banheiro", null),
      ambiente("Sala", 24),
      ambiente("Varanda", null),
    ]);

    expect(inconsistencias.map((i) => i.ambiente)).toEqual([
      "Banheiro",
      "Varanda",
    ]);
  });

  it("não confunde área zero (explícita) com área ausente", () => {
    const inconsistencias = auditarAmbientes([ambiente("Área externa", 0)]);

    expect(inconsistencias).toEqual([]);
  });

  it("retorna lista vazia para lista de ambientes vazia", () => {
    expect(auditarAmbientes([])).toEqual([]);
  });
});
