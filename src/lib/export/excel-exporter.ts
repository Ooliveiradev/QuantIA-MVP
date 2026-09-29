import writeXlsxFile, {
  type Row,
  type Sheet,
  type SheetData,
} from "write-excel-file/browser";
import { obterQuantidadesItem } from "@/lib/calculator/quantidades";
import {
  calcularLargurasColunas,
  criarCabecalhoTabela,
  criarLinhaDado,
  criarLinhaTotal,
  obterPaleta,
} from "./excel-stylist";
import { gerarConfiguracaoPadrao, gerarParecerExecutivo } from "./agent";
import type { ConfiguracaoExportacao, DadosExportacao } from "./types";

export function sanitizarNomeArquivo(
  nomeOriginal: string,
  extensao: "xlsx" | "csv" | "pdf" | "json",
  nomeProjetoCustomizado?: string,
): string {
  const alvo = nomeProjetoCustomizado || nomeOriginal;
  const base = alvo
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_\-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  const data = new Date().toISOString().slice(0, 10);
  return `Orcamento_QuantIA_${base || "projeto"}_${data}.${extensao}`;
}

/**
 * Constrói a estrutura profissional e estilizada das abas da planilha conforme
 * especificações do Agente Exportador e requisitos das Issues #89, #139 e do motor executivo.
 */
export function montarEstruturaPlanilhas(
  dados: DadosExportacao,
  configCustomizada?: ConfiguracaoExportacao,
): {
  sheets: Sheet<Blob>[];
  sheetNames: string[];
} {
  const config =
    configCustomizada ?? dados.configuracao ?? gerarConfiguracaoPadrao(dados);
  const tema = config.tema ?? "navy";
  const paleta = obterPaleta(tema);

  const dataIso = dados.dataProcessamento ?? new Date().toISOString();
  const dataFormatada = new Date(dataIso).toLocaleString("pt-BR");

  const totalAmbientes = dados.ambientes.length;

  // 1. Aba: Resumo Executivo
  const parecerNarrativo =
    config.parecerPersonalizado ??
    (config.incluirParecerExecutivo
      ? gerarParecerExecutivo(dados, config)
      : "");

  const resumoSheet: Row[] = [
    // Linha 1: Banner Principal
    [
      {
        value: "QUANTIA - RELATÓRIO TÉCNICO DE QUANTITATIVOS",
        fontWeight: "bold",
        fontSize: 14,
        textColor: paleta.primaryHeaderText,
        backgroundColor: paleta.primaryHeader,
        height: 30,
        align: "left",
        alignVertical: "center",
      },
      {
        value: `Perfil: ${config.perfil.toUpperCase()}`,
        fontWeight: "bold",
        fontSize: 10,
        textColor: paleta.accentText,
        backgroundColor: paleta.accent,
        align: "center",
        alignVertical: "center",
      },
    ],
    // Linha 2
    [],
    // Linha 3
    [
      {
        value: "Identificação do Projeto",
        fontWeight: "bold",
        fontSize: 11,
        textColor: paleta.subHeaderText,
        backgroundColor: paleta.subHeader,
      },
      {
        value: "",
        backgroundColor: paleta.subHeader,
      },
    ],
    // Linha 4
    [
      { value: "Arquivo de Origem", fontWeight: "bold" },
      { value: dados.fileName },
    ],
    // Linha 5
    [
      { value: "Data de Emissão", fontWeight: "bold" },
      { value: dataFormatada },
    ],
    // Linha 6
    [
      { value: "Motor de IA / Versão", fontWeight: "bold" },
      {
        value: `${dados.modeloIa ?? "Gemini 2.5 Flash"} (${dados.versaoPrompt ?? "v1.2"})`,
      },
    ],
    // Linha 7
    [],
    // Linha 8
    [
      {
        value: "Premissas de Obra Adotadas",
        fontWeight: "bold",
        fontSize: 11,
        textColor: paleta.subHeaderText,
        backgroundColor: paleta.subHeader,
      },
      {
        value: "",
        backgroundColor: paleta.subHeader,
      },
    ],
    // Linha 9: perda efetiva dos pisos, usada pela fórmula de área comercial.
    [
      { value: "Perda Efetiva dos Pisos", fontWeight: "bold" },
      {
        value:
          dados.resultado.areaTotalM2 > 0
            ? dados.resultado.areaComPerdaM2 / dados.resultado.areaTotalM2 - 1
            : 0,
        type: Number,
        format: "0.0%",
        align: "right",
      },
    ],
    // Linha 10
    [
      { value: "Pé-direito de Referência (m)", fontWeight: "bold" },
      {
        value: dados.premissas.peDireitoM,
        type: Number,
        format: "0.00",
        align: "right",
      },
    ],
    // Linha 11: Premissas do levantamento
    [
      { value: "Premissas do levantamento", fontWeight: "bold" },
      {
        value:
          (dados.premissas.modoCalculo === "sinapi_oficial"
            ? "SINAPI Oficial (medição de projeto)"
            : "Compra / Canteiro de Obras") +
          (dados.margemGlobalAtiva
            ? ` | Perda global: ${dados.premissas.margemPerdaPercentual}%`
            : " | Perdas padrão por material"),
      },
    ],
    // Linha 12
    [
      {
        value: "Totais da Prancha",
        fontWeight: "bold",
        fontSize: 11,
        textColor: paleta.subHeaderText,
        backgroundColor: paleta.subHeader,
      },
      {
        value: "",
        backgroundColor: paleta.subHeader,
      },
    ],
    // Linha 13: Mantém B13 para fórmulas
    [
      { value: "Área Total Bruta (m²)", fontWeight: "bold" },
      totalAmbientes > 0
        ? {
            type: "Formula" as const,
            value: `=SUM('Ambientes Auditados'!D2:D${totalAmbientes + 1})`,
            format: "0.00",
            align: "right",
          }
        : {
            value: dados.resultado.areaTotalM2,
            type: Number,
            format: "0.00",
            align: "right",
          },
    ],
    // Linha 14: Mantém =B13*(1+B9)
    [
      { value: "Área Total com Perda (m²)", fontWeight: "bold" },
      {
        type: "Formula" as const,
        value: "=B13*(1+B9)",
        format: "0.00",
        align: "right",
      },
    ],
    // Linha 15
    [],
    // Linha 16
    [
      {
        value: "Dados de Personalização do Cliente",
        fontWeight: "bold",
        fontSize: 11,
        textColor: paleta.subHeaderText,
        backgroundColor: paleta.subHeader,
      },
      { value: "", backgroundColor: paleta.subHeader },
    ],
    // Linha 17
    [
      { value: "Empreendimento / Obra", fontWeight: "bold" },
      { value: config.nomeProjeto || "Projeto Padrão" },
    ],
    // Linha 18
    [
      { value: "Cliente / Contratante", fontWeight: "bold" },
      { value: config.nomeCliente || "Não informado" },
    ],
    // Linha 19
    [
      { value: "Responsável Técnico", fontWeight: "bold" },
      { value: config.responsavelTecnico || "Não informado" },
    ],
    // Linha 20
    ...(parecerNarrativo
      ? [
          [],
          [
            {
              value: "Síntese e Parecer do Agente Exportador",
              fontWeight: "bold" as const,
              fontSize: 11,
              textColor: paleta.subHeaderText,
              backgroundColor: paleta.subHeader,
            },
            { value: "", backgroundColor: paleta.subHeader },
          ],
          [
            {
              value: parecerNarrativo,
              wrap: true,
              fontSize: 10,
              columnSpan: 2,
            },
          ],
        ]
      : []),
  ];

  // 2. Aba: Materiais
  const materiaisHeader = criarCabecalhoTabela(
    [
      { titulo: "Material", align: "left" },
      { titulo: "Categoria", align: "center" },
      { titulo: "Unidade", align: "center" },
      { titulo: "Qtd. Projeto (Líq.)", align: "right" },
      { titulo: "Perda (%)", align: "right" },
      { titulo: "Qtd. Compra (Comercial)", align: "right" },
      { titulo: "Confiança", align: "center" },
      { titulo: "Fonte Normativa", align: "left" },
      { titulo: "Vigência", align: "center" },
    ],
    tema,
  );

  const materiaisRows: Row[] = dados.resultado.itens.map((item, idx) => {
    const mem = item.memoriaEstruturada;
    const {
      projeto: qtdProjeto,
      compra: qtdCompra,
      perdaComercial,
    } = obterQuantidadesItem(item);
    const formatoQuantidade = item.unidade === "m³" ? "0.0000" : "0.00";
    const confianca = item.confianca
      ? item.confianca === "alta"
        ? "Alta"
        : item.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";

    const celulas = [
      { value: item.material, align: "left" as const },
      {
        value:
          item.material.toLowerCase().includes("piso") ||
          item.material.toLowerCase().includes("porcelanato") ||
          item.material.toLowerCase().includes("cerâmica") ||
          item.material.toLowerCase().includes("azulejo")
            ? "Revestimento"
            : "Insumo",
        align: "center" as const,
      },
      { value: item.unidade, align: "center" as const },
      {
        value: qtdProjeto,
        type: Number,
        format: formatoQuantidade,
        align: "right" as const,
      },
      {
        value: perdaComercial,
        type: Number,
        format: "0.0%",
        align: "right" as const,
      },
      qtdProjeto > 0
        ? {
            type: "Formula" as const,
            value: `=D${idx + 2}*(1+E${idx + 2})`,
            format: formatoQuantidade,
            align: "right" as const,
          }
        : {
            value: qtdCompra,
            type: Number,
            format: formatoQuantidade,
            align: "right" as const,
          },
      { value: confianca, align: "center" as const },
      {
        value: mem?.composicao?.fonte ?? "Não informada",
        align: "left" as const,
      },
      { value: mem?.composicao?.dataVigencia ?? "-", align: "center" as const },
    ];

    return criarLinhaDado(celulas, idx, tema);
  });

  const totalItens = dados.resultado.itens.length;
  const materiaisSummaryRow = criarLinhaTotal(
    [
      { value: "Total de Itens Quantificados", align: "left" },
      { value: "" },
      { value: "" },
      { value: "" },
      { value: "" },
      {
        type: "Formula" as const,
        value: `=COUNTA(A2:A${totalItens + 1})`,
        format: "0",
        align: "right",
      },
      { value: "" },
      { value: "" },
      { value: "" },
    ],
    tema,
  );

  const materiaisSheet: SheetData = [
    materiaisHeader,
    ...materiaisRows,
    ...(totalItens > 0 ? [materiaisSummaryRow] : []),
  ];

  // 3. Aba: Memória de Cálculo
  const memoriaHeader = criarCabecalhoTabela(
    [
      { titulo: "Material", align: "left" },
      { titulo: "Qtd. Projeto (Líq.)", align: "right" },
      { titulo: "Qtd. Compra (Comercial)", align: "right" },
      { titulo: "Unidade", align: "center" },
      { titulo: "Ambientes de Origem", align: "left" },
      { titulo: "Pranchas/Páginas", align: "center" },
      { titulo: "Memória de Cálculo Auditável", align: "left" },
    ],
    tema,
  );

  const memoriaRows: Row[] = dados.resultado.itens.map((item, idx) => {
    const mem = item.memoriaEstruturada;
    const ambientes = mem?.origem.ambientes.join(", ") || "Todos";
    const paginas = mem?.origem.paginas.join(", ") || "-";
    const { projeto: qtdProjeto, compra: qtdCompra } =
      obterQuantidadesItem(item);
    const formatoQuantidade = item.unidade === "m³" ? "0.0000" : "0.00";

    const celulas = [
      { value: item.material, align: "left" as const },
      {
        value: qtdProjeto,
        type: Number,
        format: formatoQuantidade,
        align: "right" as const,
      },
      {
        value: qtdCompra,
        type: Number,
        format: formatoQuantidade,
        align: "right" as const,
      },
      { value: item.unidade, align: "center" as const },
      { value: ambientes, align: "left" as const },
      { value: paginas, align: "center" as const },
      {
        value: mem?.textoFormatado || item.memoria,
        align: "left" as const,
        wrap: true,
      },
    ];

    return criarLinhaDado(celulas, idx, tema);
  });

  const memoriaSheet: SheetData = [memoriaHeader, ...memoriaRows];

  // 4. Aba: Ambientes Auditados
  const ambientesHeader = criarCabecalhoTabela(
    [
      { titulo: "Ambiente", align: "left" },
      { titulo: "Pavimento", align: "center" },
      { titulo: "Prancha/Página", align: "center" },
      { titulo: "Área (m²)", align: "right" },
      { titulo: "Confiança", align: "center" },
      { titulo: "Justificativa Técnica", align: "left" },
    ],
    tema,
  );

  const ambientesRows: Row[] = dados.ambientes.map((amb, idx) => {
    const confianca = amb.confianca
      ? amb.confianca === "alta"
        ? "Alta"
        : amb.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";

    const celulas = [
      { value: amb.nome, align: "left" as const },
      { value: amb.pavimento ?? "-", align: "center" as const },
      {
        value: amb.pagina_origem ?? 1,
        type: Number,
        align: "center" as const,
      },
      amb.area_m2 !== null
        ? {
            value: amb.area_m2,
            type: Number,
            format: "0.00",
            align: "right" as const,
          }
        : { value: "Não informada", align: "center" as const },
      { value: confianca, align: "center" as const },
      { value: amb.justificativaConfianca ?? "-", align: "left" as const },
    ];

    return criarLinhaDado(celulas, idx, tema);
  });

  const ambientesSheet: SheetData = [ambientesHeader, ...ambientesRows];

  // 5. Aba: Inconsistências
  const inconsistenciasHeader = criarCabecalhoTabela(
    [
      { titulo: "Tipo", align: "left" },
      { titulo: "Ambiente", align: "center" },
      { titulo: "Mensagem / Recomendação", align: "left" },
    ],
    tema,
  );

  const inconsistenciasRows: Row[] =
    dados.inconsistencias.length > 0
      ? dados.inconsistencias.map((inc, idx) => {
          const celulas = [
            { value: inc.tipo, align: "left" as const },
            { value: inc.ambiente ?? "-", align: "center" as const },
            { value: inc.mensagem, align: "left" as const },
          ];
          return criarLinhaDado(celulas, idx, tema);
        })
      : [
          criarLinhaDado(
            [
              { value: "Nenhuma", align: "left" as const },
              { value: "-", align: "center" as const },
              {
                value:
                  "Nenhuma inconsistência detectada na auditoria da prancha.",
                align: "left" as const,
              },
            ],
            0,
            tema,
          ),
        ];

  const inconsistenciasSheet: SheetData = [
    inconsistenciasHeader,
    ...inconsistenciasRows,
  ];

  // Montagem das abas selecionadas com larguras calculadas e congelamento de cabeçalho
  const todasAbas: Array<{
    nome: string;
    dados: SheetData;
    ativa: boolean;
    congelarLinhas?: number;
  }> = [
    {
      nome: "Resumo",
      dados: resumoSheet,
      ativa: true,
    },
    {
      nome: "Materiais",
      dados: materiaisSheet,
      ativa: true,
      congelarLinhas: 1,
    },
    {
      nome: "Memória de Cálculo",
      dados: memoriaSheet,
      ativa: config.incluirAbaMemoria,
      congelarLinhas: 1,
    },
    {
      nome: "Ambientes Auditados",
      dados: ambientesSheet,
      ativa: config.incluirAbaAmbientes,
      congelarLinhas: 1,
    },
    {
      nome: "Inconsistências",
      dados: inconsistenciasSheet,
      ativa: config.incluirAbaInconsistencias,
      congelarLinhas: 1,
    },
  ];

  const abasFiltradas = todasAbas.filter((aba) => aba.ativa);

  const sheets: Sheet<Blob>[] = abasFiltradas.map((aba) => ({
    sheet: aba.nome,
    data: aba.dados,
    columns: calcularLargurasColunas(aba.dados as Row[]),
    showGridLines: true,
    ...(aba.congelarLinhas ? { stickyRowsCount: aba.congelarLinhas } : {}),
  }));

  const sheetNames = abasFiltradas.map((aba) => aba.nome);

  return { sheets, sheetNames };
}

/**
 * Dispara o download da planilha Excel (.xlsx) com as abas estruturadas e estilizadas.
 */
export async function exportarParaExcel(
  dados: DadosExportacao,
  nomeCustomizadoOuConfig?: string | ConfiguracaoExportacao,
): Promise<void> {
  let config: ConfiguracaoExportacao | undefined;
  let nomeArquivo: string | undefined;

  if (typeof nomeCustomizadoOuConfig === "string") {
    nomeArquivo = nomeCustomizadoOuConfig;
  } else if (nomeCustomizadoOuConfig) {
    config = nomeCustomizadoOuConfig;
  }

  const { sheets } = montarEstruturaPlanilhas(dados, config);
  const finalConfig = config ?? dados.configuracao;

  const fileName =
    nomeArquivo ??
    sanitizarNomeArquivo(dados.fileName, "xlsx", finalConfig?.nomeProjeto);

  await writeXlsxFile(sheets).toFile(fileName);
}
