// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { gerarRelatorioCsv } from "@/lib/export/csv-exporter";
import {
  exportarParaExcel,
  montarEstruturaPlanilhas,
  sanitizarNomeArquivo,
} from "@/lib/export/excel-exporter";
import { baixarBlobNoNavegador } from "@/lib/export/download";
import type { DadosExportacao } from "@/lib/export/types";

vi.mock("write-excel-file/browser", () => {
  return {
    default: vi.fn(() => ({
      toFile: vi.fn().mockResolvedValue(undefined),
    })),
  };
});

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
        memoria:
          "Soma das áreas (Sala 30m² + Quarto 20m²) = 50m² + 10% perda = 55m².",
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
          textoFormatado:
            "Soma das áreas (Sala 30m² + Quarto 20m²) = 50m² + 10% perda = 55m².",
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
      confianca: "media",
      justificativaConfianca: "Área calculada por aproximação",
    },
  ],
  inconsistencias: [
    {
      tipo: "AREA_AUSENTE",
      ambiente: "Quarto",
      mensagem: "Divergência ou ausência de cota no Quarto",
    },
  ],
};

describe("sanitizador de nome de arquivo (Issue #89)", () => {
  it("remove caracteres especiais e adiciona a extensão solicitada", () => {
    const nome = sanitizarNomeArquivo(
      "Planta: Baixa / Pavimento *01*.pdf",
      "xlsx",
    );
    expect(nome).toContain("Planta_Baixa_Pavimento_01");
    expect(nome.endsWith(".xlsx")).toBe(true);

    const nomeCsv = sanitizarNomeArquivo("Projeto Sem Extensao", "csv");
    expect(nomeCsv).toContain("Projeto_Sem_Extensao");
    expect(nomeCsv.endsWith(".csv")).toBe(true);

    const nomeJson = sanitizarNomeArquivo("Projeto Teste", "json");
    expect(nomeJson).toContain("Projeto_Teste");
    expect(nomeJson.endsWith(".json")).toBe(true);
  });

  it("garante fallback caso o nome seja vazio ou contenha apenas inválidos", () => {
    const nomeFallback = sanitizarNomeArquivo("///:::***???", "xlsx");
    expect(nomeFallback).toContain("projeto");
    expect(nomeFallback.endsWith(".xlsx")).toBe(true);
  });
});

describe("gerador de CSV universal (Issue #89)", () => {
  it("exporta projeto e compra separadamente mesmo em regime oficial", () => {
    const dados: DadosExportacao = {
      ...DADOS_EXEMPLO,
      premissas: { ...DADOS_EXEMPLO.premissas, modoCalculo: "sinapi_oficial" },
      resultado: {
        ...DADOS_EXEMPLO.resultado,
        itens: [
          {
            material: "Argamassa AC-III",
            unidade: "kg",
            quantidade: 100,
            quantidadeProjeto: 100,
            quantidadeCompra: 108,
            modoCalculo: "sinapi_oficial",
            memoria: "Consumo de projeto 100 kg; compra 108 kg.",
          },
        ],
      },
    };
    const linha = gerarRelatorioCsv(dados)
      .split("\r\n")
      .find((texto) => texto.startsWith("Argamassa AC-III;kg;"));
    expect(linha).toContain(";100,00;8,00;108,00;");
    const { sheets } = montarEstruturaPlanilhas(dados);
    const materiais = sheets[1];
    const memoria = sheets[2];
    expect(materiais.data[1][3]).toMatchObject({ value: 100 });
    expect((materiais.data[1][4] as { value: number }).value).toBeCloseTo(0.08);
    expect(materiais.data[1][5]).toMatchObject({ value: "=D2*(1+E2)" });
    expect(memoria.data[1][2]).toMatchObject({ value: 108 });

    const volume: DadosExportacao = {
      ...dados,
      resultado: {
        ...dados.resultado,
        itens: [
          {
            material: "Argamassa de Assentamento",
            unidade: "m³",
            quantidade: 0.015,
            quantidadeProjeto: 0.015,
            quantidadeCompra: 0.0165,
            memoria: "Volume medido e compra.",
          },
        ],
      },
    };
    expect(gerarRelatorioCsv(volume)).toContain(
      "Argamassa de Assentamento;m³;0,0150;10,00;0,0165",
    );
    expect(montarEstruturaPlanilhas(volume).sheets[1].data[1][3]).toMatchObject(
      { format: "0.0000" },
    );
  });
  it("inclui BOM UTF-8 no início do arquivo", () => {
    const csv = gerarRelatorioCsv(DADOS_EXEMPLO);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
  });

  it("contém seções obrigatórias e rastreabilidade técnica", () => {
    const csv = gerarRelatorioCsv(DADOS_EXEMPLO);

    expect(csv).toContain("IDENTIFICAÇÃO DO PROJETO");
    expect(csv).toContain("QUANTITATIVO DE MATERIAIS");
    expect(csv).toContain("MEMÓRIA DE CÁLCULO");
    expect(csv).toContain("AMBIENTES AUDITADOS");
    expect(csv).toContain("INCONSISTÊNCIAS E ALERTAS");

    expect(csv).toContain("Porcelanato 90x90");
    expect(csv).toContain("SINAPI 87879");
    expect(csv).toContain("Sala, Quarto");
    expect(csv).toContain("1, 2");
    expect(csv).toContain("55,00");
  });

  it("formata itens com diferentes níveis de confiança e campos opcionais ausentes", () => {
    const dadosVariados: DadosExportacao = {
      fileName: 'Planta; com "aspas" e\nquebras.pdf',
      premissas: { margemPerdaPercentual: 5, peDireitoM: 2.6 },
      resultado: {
        areaTotalM2: 100,
        areaComPerdaM2: 105,
        itens: [
          {
            material: "Cerâmica Piso",
            unidade: "m²",
            quantidade: 20,
            memoria: "20m² de piso",
            confianca: "media",
          },
          {
            material: "Argamassa AC-I",
            unidade: "kg",
            quantidade: 80,
            memoria: "80kg de argamassa",
            confianca: "baixa",
          },
          {
            material: "Pintura Látex",
            unidade: "l",
            quantidade: 15,
            memoria: "15l de tinta",
          },
        ],
      },
      ambientes: [
        {
          nome: "Cozinha",
          area_m2: null,
          tipo_acabamento_informado: null,
          confianca: "baixa",
        },
      ],
      inconsistencias: [],
    };

    const csv = gerarRelatorioCsv(dadosVariados);
    expect(csv).toContain("Média");
    expect(csv).toContain("Baixa");
    expect(csv).toContain("Cozinha");
    expect(csv).toContain("Não informada");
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

    // Verifica presença de metadados e fórmulas na aba Resumo
    const resumo = sheets[0];
    const textoResumo = JSON.stringify(resumo);
    expect(textoResumo).toContain("Planta Baixa_Pavimento 01 (Final).pdf");
    expect(textoResumo).toContain("Gemini 2.5 Flash");
    expect(textoResumo).toContain("Formula");
    expect(textoResumo).toContain("=SUM('Ambientes Auditados'!D2:D3)");
    expect(textoResumo).toContain("=B13*(1+B9)");

    // Verifica dados e linha de resumo na aba Materiais
    const materiais = sheets[1];
    const textoMateriais = JSON.stringify(materiais);
    expect(textoMateriais).toContain("Porcelanato 90x90");
    expect(textoMateriais).toContain("SINAPI 87879");
    expect(textoMateriais).toContain("Qtd. Projeto (Líq.)");
    expect(textoMateriais).toContain("Qtd. Compra (Comercial)");
    expect(textoMateriais).toContain("=D2*(1+E2)");
    expect(textoMateriais).toContain("Total de Itens Quantificados");
    expect(textoMateriais).toContain("=COUNTA(A2:A2)");

    // Verifica dados na aba Ambientes
    const ambientes = sheets[3];
    const textoAmbientes = JSON.stringify(ambientes);
    expect(textoAmbientes).toContain("Sala");
    expect(textoAmbientes).toContain("Quarto");

    // Verifica dados na aba Inconsistências
    const inconsistencias = sheets[4];
    const textoInconsistencias = JSON.stringify(inconsistencias);
    expect(textoInconsistencias).toContain("AREA_AUSENTE");
    expect(textoInconsistencias).toContain("Quarto");
  });

  it("trata itens com categorias, confianças e memórias parciais no Excel", () => {
    const dadosParciais: DadosExportacao = {
      fileName: "Teste.pdf",
      premissas: { margemPerdaPercentual: 0, peDireitoM: 3.0 },
      resultado: {
        areaTotalM2: 40,
        areaComPerdaM2: 40,
        itens: [
          {
            material: "Piso Vinílico",
            unidade: "m²",
            quantidade: 40,
            memoria: "40m²",
            confianca: "media",
            memoriaEstruturada: {
              origem: { ambientes: ["Sala"], paginas: [], classeDado: "lido" },
              grandezaBase: 40,
              unidadeBase: "m²",
              perdaAplicadaPercentual: 0,
              grandezaComPerda: 40,
              textoFormatado: "40m²",
            },
          },
          {
            material: "Rejunte Acrílico",
            unidade: "kg",
            quantidade: 5,
            memoria: "5kg",
            confianca: "baixa",
          },
        ],
      },
      ambientes: [
        {
          nome: "Depósito",
          area_m2: null,
          tipo_acabamento_informado: null,
          confianca: "baixa",
        },
      ],
      inconsistencias: [],
    };

    const { sheets } = montarEstruturaPlanilhas(dadosParciais);
    const jsonMateriais = JSON.stringify(sheets[1]);
    expect(jsonMateriais).toContain("Revestimento");
    expect(jsonMateriais).toContain("Insumo");
    expect(jsonMateriais).toContain("Média");
    expect(jsonMateriais).toContain("Baixa");

    const jsonInconsistencias = JSON.stringify(sheets[4]);
    expect(jsonInconsistencias).toContain("Nenhuma inconsistência");
  });

  it("exporta para Excel chamando a rotina de escrita", async () => {
    await expect(exportarParaExcel(DADOS_EXEMPLO)).resolves.toBeUndefined();
    await expect(
      exportarParaExcel(DADOS_EXEMPLO, "customizado.xlsx"),
    ).resolves.toBeUndefined();
    await expect(
      exportarParaExcel(DADOS_EXEMPLO, {
        nomeProjeto: "Edifício Horizonte",
        nomeCliente: "Construtora Silva",
        responsavelTecnico: "Eng. João",
        perfil: "comercial",
        tema: "emerald",
        incluirParecerExecutivo: true,
        incluirAbaMemoria: true,
        incluirAbaAmbientes: true,
        incluirAbaInconsistencias: true,
      }),
    ).resolves.toBeUndefined();
  });

  it("aplica personalização de cliente, tema e abas opcionais", () => {
    const { sheets, sheetNames } = montarEstruturaPlanilhas(DADOS_EXEMPLO, {
      nomeProjeto: "Torre Bella Vita",
      nomeCliente: "Incorporadora ABC",
      responsavelTecnico: "Eng. Ana Paula - CREA 54321",
      perfil: "tecnico",
      tema: "emerald",
      incluirParecerExecutivo: true,
      parecerPersonalizado: "Parecer técnico customizado de homologação.",
      incluirAbaMemoria: true,
      incluirAbaAmbientes: false,
      incluirAbaInconsistencias: false,
    });

    // Ambientes e Inconsistências desativadas na configuração
    expect(sheetNames).toEqual(["Resumo", "Materiais", "Memória de Cálculo"]);
    expect(sheets.length).toBe(3);

    const jsonResumo = JSON.stringify(sheets[0]);
    expect(jsonResumo).toContain("Torre Bella Vita");
    expect(jsonResumo).toContain("Incorporadora ABC");
    expect(jsonResumo).toContain("Eng. Ana Paula - CREA 54321");
    expect(jsonResumo).toContain("Parecer técnico customizado de homologação.");
    expect(jsonResumo).toContain("#064E3B"); // Cor primária do tema emerald
  });
});

describe("utilitário de download no navegador (download.ts)", () => {
  it("dispara download para string e para Blob sem erro no DOM", () => {
    const createObjectURLSpy = vi.fn().mockReturnValue("blob:mock-url");
    const revokeObjectURLSpy = vi.fn();
    window.URL.createObjectURL = createObjectURLSpy;
    window.URL.revokeObjectURL = revokeObjectURLSpy;

    expect(() => {
      baixarBlobNoNavegador("conteudo csv teste", "teste.csv", "text/csv");
    }).not.toThrow();

    const blob = new Blob(["conteudo binario"], {
      type: "application/octet-stream",
    });
    expect(() => {
      baixarBlobNoNavegador(blob, "teste.xlsx");
    }).not.toThrow();

    expect(createObjectURLSpy).toHaveBeenCalled();
  });
});
