import { describe, expect, it } from "vitest";
import {
  extrairNomeProjeto,
  gerarConfiguracaoPadrao,
  gerarParecerExecutivo,
  PALETAS_TEMA,
} from "./agent";
import type { DadosExportacao } from "./types";

const DADOS_TESTE: DadosExportacao = {
  fileName: "Planta_Baixa_Edificio_Horizonte.pdf",
  premissas: {
    margemPerdaPercentual: 8,
    peDireitoM: 2.8,
  },
  resultado: {
    areaTotalM2: 120.5,
    areaComPerdaM2: 130.14,
    itens: [
      {
        material: "Porcelanato 80x80",
        unidade: "m²",
        quantidade: 130.14,
        memoria: "120.5m² + 8%",
        confianca: "alta",
      },
      {
        material: "Rodapé Poliestireno",
        unidade: "m",
        quantidade: 45.0,
        memoria: "Perímetro deduzindo portas",
        confianca: "alta",
      },
    ],
  },
  ambientes: [
    {
      nome: "Sala Estar",
      area_m2: 40.5,
      tipo_acabamento_informado: null,
      confianca: "alta",
    },
    {
      nome: "Suíte Master",
      area_m2: 35.0,
      tipo_acabamento_informado: null,
      confianca: "alta",
    },
    {
      nome: "Cozinha",
      area_m2: 45.0,
      tipo_acabamento_informado: null,
      confianca: "alta",
    },
  ],
  inconsistencias: [
    {
      tipo: "AREA_AUSENTE",
      ambiente: "Varanda",
      mensagem: "Cota não identificada",
    },
  ],
};

describe("Agente Exportador (agent.ts)", () => {
  it("extrai nome limpo do projeto a partir do nome do arquivo", () => {
    expect(extrairNomeProjeto("Planta_Baixa_Edificio_Horizonte.pdf")).toBe(
      "Planta Baixa Edificio Horizonte",
    );
    expect(extrairNomeProjeto("projeto-completo_v2.PDF")).toBe(
      "projeto completo v2",
    );
    expect(extrairNomeProjeto("")).toBe("Projeto QuantIA");
  });

  it("gera configuração padrão inteligente completa", () => {
    const config = gerarConfiguracaoPadrao(DADOS_TESTE);

    expect(config.nomeProjeto).toBe("Planta Baixa Edificio Horizonte");
    expect(config.perfil).toBe("comercial");
    expect(config.tema).toBe("navy");
    expect(config.incluirParecerExecutivo).toBe(true);
    expect(config.incluirAbaMemoria).toBe(true);
    expect(config.incluirAbaAmbientes).toBe(true);
    expect(config.incluirAbaInconsistencias).toBe(true);
  });

  it("sintetiza parecer executivo para perfil Comercial", () => {
    const parecer = gerarParecerExecutivo(DADOS_TESTE, { perfil: "comercial" });

    expect(parecer).toContain("Levantamento executivo elaborado");
    expect(parecer).toContain("3 ambiente(s)");
    expect(parecer).toContain("120,50 m²");
    expect(parecer).toContain("8%");
    expect(parecer).toContain("Porcelanato 80x80");
  });

  it("sintetiza parecer executivo para perfil Técnico", () => {
    const parecer = gerarParecerExecutivo(DADOS_TESTE, { perfil: "tecnico" });

    expect(parecer).toContain("Levantamento analítico de quantitativos");
    expect(parecer).toContain("2.80 m");
    expect(parecer).toContain("2 insumo(s)");
    expect(parecer).toContain("SINAPI e TCPO PINI");
  });

  it("sintetiza parecer executivo para perfil Auditoria reportando inconsistências", () => {
    const parecer = gerarParecerExecutivo(DADOS_TESTE, { perfil: "auditoria" });

    expect(parecer).toContain("Relatório de rastreabilidade");
    expect(parecer).toContain("1 apontamento(s)");
  });

  it("sintetiza parecer executivo para perfil Auditoria sem inconsistências", () => {
    const dadosLimpos: DadosExportacao = {
      ...DADOS_TESTE,
      inconsistencias: [],
    };
    const parecer = gerarParecerExecutivo(dadosLimpos, { perfil: "auditoria" });

    expect(parecer).toContain("sem divergências detectadas");
  });

  it("contém paletas válidas para todos os temas suportados", () => {
    const temas = ["navy", "emerald", "graphite"] as const;

    for (const tema of temas) {
      const paleta = PALETAS_TEMA[tema];
      expect(paleta).toBeDefined();
      expect(paleta.primaryHeader.startsWith("#")).toBe(true);
      expect(paleta.primaryHeaderText.startsWith("#")).toBe(true);
      expect(paleta.accent.startsWith("#")).toBe(true);
      expect(paleta.zebraLight.startsWith("#")).toBe(true);
    }
  });
});
