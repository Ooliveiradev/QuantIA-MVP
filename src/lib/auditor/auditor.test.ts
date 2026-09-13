import { describe, expect, it } from "vitest";
import type { Ambiente } from "@/types/extraction";
import {
  auditarAmbientes,
  auditarCadeia,
  verificarAcabamentoAusente,
  verificarAmbientesDuplicados,
  verificarAreaAusente,
  verificarAreaForaDeFaixa,
  verificarConfiancaBaixa,
} from "@/lib/auditor/auditor";
import type { ResultadoCalculo } from "@/types/calculo";

function ambiente(
  nome: string,
  area_m2: number | null,
  tipo_acabamento_informado: string | null = null,
  pagina_origem: number = 1,
): Ambiente {
  return { nome, area_m2, tipo_acabamento_informado, pagina_origem };
}

describe("Agente Auditor (src/lib/auditor)", () => {
  describe("Regra 1: Áreas Ausentes (verificarAreaAusente e auditarAmbientes)", () => {
    it("não gera inconsistências quando todos os ambientes têm área", () => {
      const inconsistencias = auditarAmbientes([
        ambiente("Sala", 24),
        ambiente("Quarto", 12),
      ]);

      expect(inconsistencias).toEqual([]);
    });

    it("detecta ambiente com área ausente (null) com severidade alta", () => {
      const inconsistencias = auditarAmbientes([
        ambiente("Sala", 24),
        ambiente("Banheiro", null, null, 2),
      ]);

      expect(inconsistencias).toEqual([
        {
          tipo: "AREA_AUSENTE",
          ambiente: "Banheiro",
          mensagem:
            '"Banheiro" foi identificado na planta (página 2), mas não tem área extraída. Verifique a planta original.',
          severidade: "alta",
          pagina: 2,
          acaoSugerida: "Verifique a planta original.",
        },
      ]);
    });

    it("funciona diretamente via verificarAreaAusente", () => {
      const inconsistencias = verificarAreaAusente([
        ambiente("Varanda", null, null, 1),
      ]);
      expect(inconsistencias).toHaveLength(1);
      expect(inconsistencias[0].tipo).toBe("AREA_AUSENTE");
    });

    it("não confunde área zero (explícita) com área ausente", () => {
      const inconsistencias = auditarAmbientes([ambiente("Área externa", 0)]);
      expect(inconsistencias).toEqual([]);
    });

    it("retorna lista vazia para lista de ambientes vazia", () => {
      expect(auditarAmbientes([])).toEqual([]);
    });
  });

  describe("Regra 2: Acabamento Ausente (verificarAcabamentoAusente)", () => {
    it("detecta cômodo sem acabamento quando outros possuem especificação na prancha", () => {
      const ambientes = [
        ambiente("Sala", 25, "Porcelanato 90x90", 1),
        ambiente("Quarto", 15, "Laminado", 1),
        ambiente("Depósito", 4, null, 1),
      ];

      const inconsistencias = verificarAcabamentoAusente(ambientes);
      expect(inconsistencias).toHaveLength(1);
      expect(inconsistencias[0].tipo).toBe("ACABAMENTO_AUSENTE");
      expect(inconsistencias[0].ambiente).toBe("Depósito");
      expect(inconsistencias[0].severidade).toBe("baixa");
      expect(inconsistencias[0].mensagem).toContain("não possui acabamento de piso especificado");
    });

    it("não alerta quando nenhum ambiente possui acabamento (planta sem legenda)", () => {
      const ambientes = [
        ambiente("Sala", 25, null),
        ambiente("Quarto", 15, null),
      ];

      expect(verificarAcabamentoAusente(ambientes)).toEqual([]);
    });
  });

  describe("Regra 3: Área Fora de Faixa (verificarAreaForaDeFaixa)", () => {
    it("alerta quando um cômodo possui área implausível para sua tipologia", () => {
      const ambientes = [
        ambiente("Banheiro Social", 45, "Cerâmica", 1), // Limite max banheiro: 30m²
        ambiente("Quarto 1", 2.0, "Laminado", 1), // Limite min quarto: 3.5m²
        ambiente("Sala de Estar", 25, "Porcelanato", 1), // Normal (4m² a 150m²)
      ];

      const inconsistencias = verificarAreaForaDeFaixa(ambientes);
      expect(inconsistencias).toHaveLength(2);

      const bwc = inconsistencias.find((i) => i.ambiente === "Banheiro Social");
      expect(bwc).toBeDefined();
      expect(bwc?.tipo).toBe("AREA_FORA_DE_FAIXA");
      expect(bwc?.severidade).toBe("media");
      expect(bwc?.mensagem).toContain("parece atípica");

      const quarto = inconsistencias.find((i) => i.ambiente === "Quarto 1");
      expect(quarto).toBeDefined();
      expect(quarto?.tipo).toBe("AREA_FORA_DE_FAIXA");
    });

    it("permite limites de faixas customizados", () => {
      const ambientes = [ambiente("Quarto Compacto", 3.0, "Piso", 1)];

      // Com limite customizado de min 2.5m², 3.0m² é válido
      const inconsistencias = verificarAreaForaDeFaixa(ambientes, {
        quarto: { min: 2.5, max: 50 },
      });

      expect(inconsistencias).toEqual([]);
    });
  });

  describe("Regra 4: Ambientes Duplicados (verificarAmbientesDuplicados)", () => {
    it("detecta duplicidade de ambientes com mesmo nome e mesma área na mesma prancha", () => {
      const ambientes = [
        ambiente("Quarto 1", 14, "Laminado", 1),
        ambiente("Quarto 1", 14, "Laminado", 1),
      ];

      const inconsistencias = verificarAmbientesDuplicados(ambientes);
      expect(inconsistencias).toHaveLength(1);
      expect(inconsistencias[0].tipo).toBe("AMBIENTE_DUPLICADO");
      expect(inconsistencias[0].severidade).toBe("alta");
      expect(inconsistencias[0].mensagem).toContain("detectado 2 vezes");
    });

    it("não alerta duplicidade para ambientes com áreas diferentes ou nomes distintos", () => {
      const ambientes = [
        ambiente("Quarto 1", 14, "Laminado", 1),
        ambiente("Quarto 2", 14, "Laminado", 1),
        ambiente("Quarto 1", 18, "Laminado", 2),
      ];

      expect(verificarAmbientesDuplicados(ambientes)).toEqual([]);
    });
  });

  describe("Regra 5: Confiança Baixa (verificarConfiancaBaixa)", () => {
    it("alerta quando itens calculados possuem confiança baixa", () => {
      const itens = [
        {
          material: "Rodapé Linear",
          unidade: "m",
          quantidade: 30,
          memoria: "...",
          confianca: "baixa" as const,
        },
      ];

      const inconsistencias = verificarConfiancaBaixa(itens);
      expect(inconsistencias).toHaveLength(1);
      expect(inconsistencias[0].tipo).toBe("CONFIANCA_BAIXA");
      expect(inconsistencias[0].severidade).toBe("baixa");
    });
  });

  describe("Cadeia Completa (auditarCadeia)", () => {
    it("ordena inconsistências por severidade (alta -> media -> baixa)", () => {
      const ambientes: Ambiente[] = [
        ambiente("Banheiro Sem Medida", null, null, 1), // AREA_AUSENTE (alta)
        ambiente("Lavabo Gigante", 35, "Cerâmica", 1), // AREA_FORA_DE_FAIXA (media)
        ambiente("Depósito Sem Acabamento", 5, null, 1), // ACABAMENTO_AUSENTE (baixa)
      ];

      const resultado: ResultadoCalculo = {
        areaTotalM2: 40,
        areaComPerdaM2: 43.2,
        itens: [
          {
            material: "Piso",
            unidade: "m²",
            quantidade: 43.2,
            memoria: "...",
            confianca: "baixa",
          },
        ],
      };

      const inconsistencias = auditarCadeia({ ambientes, resultado });
      expect(inconsistencias.length).toBeGreaterThanOrEqual(4);

      // Alta primeiro
      expect(inconsistencias[0].severidade).toBe("alta");
      // Média depois
      expect(inconsistencias.some((i) => i.severidade === "media")).toBe(true);
      // Baixa no final
      const ultimas = inconsistencias.slice(-2);
      expect(ultimas.every((i) => i.severidade === "baixa")).toBe(true);
    });

    it("audita divergências inter-disciplinares através de auditarCadeia", () => {
      const ambientes: Ambiente[] = [ambiente("Sala", 20, "Porcelanato")];
      const divergencias = [
        {
          ambiente: "Sala",
          areaArquiteturaM2: 20,
          areaDisciplinaM2: 26,
          disciplina: "eletrico" as const,
          diferencaM2: 6,
          percentualDivergencia: 30,
        },
      ];

      const inconsistencias = auditarCadeia({ ambientes, divergencias });
      expect(inconsistencias.some((i) => i.tipo === "DIVERGENCIA_DISCIPLINAS")).toBe(true);
      const div = inconsistencias.find((i) => i.tipo === "DIVERGENCIA_DISCIPLINAS");
      expect(div?.severidade).toBe("media");
      expect(div?.mensagem).toContain("Elétrica");
    });
  });
});
