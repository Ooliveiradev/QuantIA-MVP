import writeXlsxFile, {
  type Row,
  type Sheet,
  type SheetData,
} from "write-excel-file/browser";
import type { DadosExportacao } from "@/lib/export/types";

export function sanitizarNomeArquivo(
  nomeOriginal: string,
  extensao: "xlsx" | "csv" | "pdf" | "json",
): string {
  const base = nomeOriginal
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_\-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
  const data = new Date().toISOString().slice(0, 10);
  return `Orcamento_QuantIA_${base || "projeto"}_${data}.${extensao}`;
}

/**
 * Constrói a estrutura pura das 5 abas da planilha conforme exigido na Issue #89 e #139.
 * Retorna as abas e os nomes para facilitar testes unitários determinísticos.
 */
export function montarEstruturaPlanilhas(dados: DadosExportacao): {
  sheets: Sheet<Blob>[];
  sheetNames: string[];
} {
  const dataIso = dados.dataProcessamento ?? new Date().toISOString();
  const dataFormatada = new Date(dataIso).toLocaleString("pt-BR");

  // Total de ambientes auditados para intervalo de fórmula no Excel
  const totalAmbientes = dados.ambientes.length;

  // 1. Aba: Resumo (com fórmulas ativas vinculando à aba Ambientes e premissas)
  const resumoSheet: Row[] = [
    [
      {
        value: "QUANTIA - RELATÓRIO TÉCNICO DE QUANTITATIVOS",
        fontWeight: "bold",
        fontSize: 14,
      },
    ],
    [],
    [{ value: "Identificação do Projeto", fontWeight: "bold" }],
    [{ value: "Arquivo de Origem" }, { value: dados.fileName }],
    [{ value: "Data de Emissão" }, { value: dataFormatada }],
    [
      { value: "Motor de IA / Versão" },
      {
        value: `${dados.modeloIa ?? "Gemini 2.5 Flash"} (${dados.versaoPrompt ?? "v1.2"})`,
      },
    ],
    [],
    [{ value: "Premissas de Obra Adotadas", fontWeight: "bold" }],
    [
      { value: "Margem de Perda Global" },
      {
        value: dados.premissas.margemPerdaPercentual / 100,
        type: Number,
        format: "0.0%",
      },
    ],
    [
      { value: "Pé-direito de Referência (m)" },
      { value: dados.premissas.peDireitoM, type: Number, format: "0.00" },
    ],
    [],
    [{ value: "Totais da Prancha", fontWeight: "bold" }],
    [
      { value: "Área Total Bruta (m²)" },
      totalAmbientes > 0
        ? {
            type: "Formula",
            value: `=SUM('Ambientes Auditados'!D2:D${totalAmbientes + 1})`,
            format: "0.00",
          }
        : { value: dados.resultado.areaTotalM2, type: Number, format: "0.00" },
    ],
    [
      { value: "Área Total com Perda (m²)" },
      {
        type: "Formula",
        value: "=B13*(1+B9)",
        format: "0.00",
      },
    ],
  ];

  // 2. Aba: Materiais
  const materiaisHeader: Row = [
    { value: "Material", fontWeight: "bold" },
    { value: "Categoria", fontWeight: "bold" },
    { value: "Unidade", fontWeight: "bold" },
    { value: "Quantidade", fontWeight: "bold" },
    { value: "Perda (%)", fontWeight: "bold" },
    { value: "Confiança", fontWeight: "bold" },
    { value: "Fonte Normativa", fontWeight: "bold" },
    { value: "Vigência", fontWeight: "bold" },
  ];

  const materiaisRows: Row[] = dados.resultado.itens.map((item) => {
    const mem = item.memoriaEstruturada;
    const perdaVal = mem ? mem.perdaAplicadaPercentual / 100 : 0;
    const confianca = item.confianca
      ? item.confianca === "alta"
        ? "Alta"
        : item.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";

    return [
      { value: item.material },
      {
        value:
          item.material.toLowerCase().includes("piso") ||
          item.material.toLowerCase().includes("porcelanato") ||
          item.material.toLowerCase().includes("cerâmica")
            ? "Revestimento"
            : "Insumo",
      },
      { value: item.unidade },
      { value: item.quantidade, type: Number, format: "0.00" },
      { value: perdaVal, type: Number, format: "0.0%" },
      { value: confianca },
      { value: mem?.composicao?.fonte ?? "SINAPI / TCPO PINI" },
      { value: mem?.composicao?.dataVigencia ?? "-" },
    ];
  });

  const totalItens = dados.resultado.itens.length;
  const materiaisSummaryRow: Row = [
    { value: "Total de Itens Orçados", fontWeight: "bold" },
    { value: "" },
    { value: "" },
    {
      type: "Formula",
      value: `=COUNTA(A2:A${totalItens + 1})`,
      fontWeight: "bold",
      format: "0",
    },
    { value: "" },
    { value: "" },
    { value: "" },
    { value: "" },
  ];

  const materiaisSheet: SheetData = [
    materiaisHeader,
    ...materiaisRows,
    ...(totalItens > 0 ? [materiaisSummaryRow] : []),
  ];

  // 3. Aba: Memória de Cálculo
  const memoriaHeader: Row = [
    { value: "Material", fontWeight: "bold" },
    { value: "Quantidade", fontWeight: "bold" },
    { value: "Unidade", fontWeight: "bold" },
    { value: "Ambientes de Origem", fontWeight: "bold" },
    { value: "Pranchas/Páginas", fontWeight: "bold" },
    { value: "Memória de Cálculo Auditável", fontWeight: "bold" },
  ];

  const memoriaRows: Row[] = dados.resultado.itens.map((item) => {
    const mem = item.memoriaEstruturada;
    const ambientes = mem?.origem.ambientes.join(", ") || "Todos";
    const paginas = mem?.origem.paginas.join(", ") || "-";

    return [
      { value: item.material },
      { value: item.quantidade, type: Number, format: "0.00" },
      { value: item.unidade },
      { value: ambientes },
      { value: paginas },
      { value: item.memoria },
    ];
  });

  const memoriaSheet: SheetData = [memoriaHeader, ...memoriaRows];

  // 4. Aba: Ambientes Auditados
  const ambientesHeader: Row = [
    { value: "Ambiente", fontWeight: "bold" },
    { value: "Pavimento", fontWeight: "bold" },
    { value: "Prancha/Página", fontWeight: "bold" },
    { value: "Área (m²)", fontWeight: "bold" },
    { value: "Confiança", fontWeight: "bold" },
    { value: "Justificativa Técnica", fontWeight: "bold" },
  ];

  const ambientesRows: Row[] = dados.ambientes.map((amb) => {
    const confianca = amb.confianca
      ? amb.confianca === "alta"
        ? "Alta"
        : amb.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";

    return [
      { value: amb.nome },
      { value: amb.pavimento ?? "-" },
      { value: amb.pagina_origem ?? 1, type: Number },
      amb.area_m2 !== null
        ? { value: amb.area_m2, type: Number, format: "0.00" }
        : { value: "Não informada" },
      { value: confianca },
      { value: amb.justificativaConfianca ?? "-" },
    ];
  });

  const ambientesSheet: SheetData = [ambientesHeader, ...ambientesRows];

  // 5. Aba: Inconsistências
  const inconsistenciasHeader: Row = [
    { value: "Tipo", fontWeight: "bold" },
    { value: "Ambiente", fontWeight: "bold" },
    { value: "Mensagem / Recomendação", fontWeight: "bold" },
  ];

  const inconsistenciasRows: Row[] =
    dados.inconsistencias.length > 0
      ? dados.inconsistencias.map((inc) => [
          { value: inc.tipo },
          { value: inc.ambiente ?? "-" },
          { value: inc.mensagem },
        ])
      : [
          [
            { value: "Nenhuma" },
            { value: "-" },
            {
              value:
                "Nenhuma inconsistência detectada na auditoria da prancha.",
            },
          ],
        ];

  const inconsistenciasSheet: SheetData = [
    inconsistenciasHeader,
    ...inconsistenciasRows,
  ];

  return {
    sheets: [
      { sheet: "Resumo", data: resumoSheet },
      { sheet: "Materiais", data: materiaisSheet },
      { sheet: "Memória de Cálculo", data: memoriaSheet },
      { sheet: "Ambientes Auditados", data: ambientesSheet },
      { sheet: "Inconsistências", data: inconsistenciasSheet },
    ],
    sheetNames: [
      "Resumo",
      "Materiais",
      "Memória de Cálculo",
      "Ambientes Auditados",
      "Inconsistências",
    ],
  };
}

/**
 * Dispara o download da planilha Excel (.xlsx) com as 5 abas estruturadas.
 */
export async function exportarParaExcel(
  dados: DadosExportacao,
  nomeCustomizado?: string,
): Promise<void> {
  const { sheets } = montarEstruturaPlanilhas(dados);
  const fileName =
    nomeCustomizado ?? sanitizarNomeArquivo(dados.fileName, "xlsx");

  await writeXlsxFile(sheets).toFile(fileName);
}
