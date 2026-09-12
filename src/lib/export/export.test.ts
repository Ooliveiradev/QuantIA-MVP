import { describe, expect, it } from "vitest";
import { gerarRelatorioCsv } from "@/lib/export/csv-exporter";
import {
  montarEstruturaPlanilhas,
  sanitizarNomeArquivo,
} from "@/lib/export/excel-exporter";
import type { DadosExportacao } from "@/lib/export/types";

const DADOS_EXEMPLO: DadosExportacao = {
  fileName: "Planta Baixa_Pavimento 01 (Final).pdf",
  dataProcessamento: "2026-09-11T20:00:00.000Z",
  modeloIa: "Gemini 2.5 Flash",
  versaoPrompt: "v1.2",
  premissas: {
    margemPerdaPercentual: 10,
    peDireitoM: 2.8,
  },
  resultado: {
    areaTotalM2: 50,
    areaComPerdaM2: 55,
    itens: [
      {
        material: "Porcelanato 90x90",
        unidade: "m²",
        quantidade: 55,
        memoria: "Soma das áreas (Sala 30m² + Quarto 20m²) = 50m² + 10% perda = 55m².",
        confianca: "alta",
        memoriaEstruturada: {
          origem: {
            ambientes: ["Sala", "Quarto"],
            paginas: [1, 2],
            classeDado: "lido",
          },
          grandezaBase: 50,
          unidadeBase: "m²",
          perdaAplicadaPercentual: 10,
          grandezaComPerda: 55,
          composicao: {
            fonte: "SINAPI 87879",
            consumoPorUnidade: 1,
            unidadeConsumo: "m²",
            dataVigencia: "2026-08",
          },
          textoFormatado: "Soma das áreas (Sala 30m² + Quarto 20m²) = 50m² + 10% perda = 55m².",
        },
      },
    ],
  },
  ambientes: [
    {
      nome: "Sala",
      pavimento: "Térreo",
      area_m2: 30,
      tipo_acabamento_informado: "Porcelanato 90x90",
      pagina_origem: 1,
      confianca: "alta",
      justificativaConfianca: "Área e cota legíveis",
    },
    {
      nome: "Quarto",
      pavimento: "Térreo",
      area_m2: 20,
      tipo_acabamento_informado: "Porcelanato 90x90",
      pagina_origem: 2,
      confianca: "alta",
      justificativaConfianca: "Área legível",
    },
  ],
  inconsistencias: [
    {
      tipo: "AREA_AUSENTE",
      ambiente: "Sala",
      mensagem: "Verificar cota da porta",
    },
  ],
};

describe("sanitização do nome de arquivo", () => {
  it("limpa caracteres especiais e anexa data e extensão corretas", () => {
    const nome = sanitizarNomeArquivo("Projeto_Casa (Rev 02).pdf", "xlsx");
    expect(nome).toMatch(/^Orcamento_QuantIA_Projeto_Casa_Rev_02_\d{4}-\d{2}-\d{2}\.xlsx$/);
  });
});

describe("gerador de CSV (Issue #89)", () => {
  it("inclui BOM UTF-8 e todas as 5 seções obrigatórias", () => {
    const csv = gerarRelatorioCsv(DADOS_EXEMPLO);

    // Começa com BOM UTF-8
    expect(csv.startsWith("\uFEFF")).toBe(true);

    // Contém as 5 seções
    expect(csv).toContain("# 1. IDENTIFICAÇÃO DO PROJETO");
    expect(csv).toContain("# 2. QUANTITATIVO DE MATERIAIS");
    expect(csv).toContain("# 3. MEMÓRIA DE CÁLCULO");
    expect(csv).toContain("# 4. AMBIENTES AUDITADOS");
    expect(csv).toContain("# 5. INCONSISTÊNCIAS");

    // Contém dados dos materiais e rastreabilidade
    expect(csv).toContain("Porcelanato 90x90");
    expect(csv).toContain("SINAPI 87879");
    expect(csv).toContain("Sala, Quarto");
    expect(csv).toContain("1, 2");
    expect(csv).toContain("55,00");
  });
});

describe("montador de estrutura Excel (Issue #89)", () => {
  it("cria exatamente 5 abas com os nomes corretos", () => {
    const { sheets, sheetNames } = montarEstruturaPlanilhas(DADOS_EXEMPLO);

    expect(sheetNames).toEqual([
      "Resumo",
      "Materiais",
      "Memória de Cálculo",
      "Ambientes Auditados",
      "Inconsistências",
    ]);
    expect(sheets.length).toBe(5);

    // Verifica presença de metadados na aba Resumo
    const resumo = sheets[0];
    const textoResumo = JSON.stringify(resumo);
    expect(textoResumo).toContain("Planta Baixa_Pavimento 01 (Final).pdf");
    expect(textoResumo).toContain("Gemini 2.5 Flash");

    // Verifica dados na aba Materiais
    const materiais = sheets[1];
    const textoMateriais = JSON.stringify(materiais);
    expect(textoMateriais).toContain("Porcelanato 90x90");
    expect(textoMateriais).toContain("SINAPI 87879");

    // Verifica dados na aba Ambientes
    const ambientes = sheets[3];
    const textoAmbientes = JSON.stringify(ambientes);
    expect(textoAmbientes).toContain("Sala");
    expect(textoAmbientes).toContain("Quarto");
  });
});
