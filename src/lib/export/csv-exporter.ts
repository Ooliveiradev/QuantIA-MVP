import type { DadosExportacao } from "@/lib/export/types";
import { obterQuantidadesItem } from "@/lib/calculator/quantidades";

function escaparCsv(campo: string | number | null | undefined): string {
  if (campo === null || campo === undefined) return "";
  const texto = String(campo);
  if (
    texto.includes(";") ||
    texto.includes('"') ||
    texto.includes("\n") ||
    texto.includes("\r")
  ) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

function formatarNumeroCsv(valor: number, casas = 2): string {
  return valor.toFixed(casas).replace(".", ",");
}

/**
 * Gera um CSV universal compatível com Excel brasileiro (delimitador ';' e BOM UTF-8).
 * Atende aos requisitos da Issue #89 com rastreabilidade completa.
 */
export function gerarRelatorioCsv(dados: DadosExportacao): string {
  const linhas: string[] = [];
  const dataIso = dados.dataProcessamento ?? new Date().toISOString();
  const dataFormatada = new Date(dataIso).toLocaleString("pt-BR");

  // 1. Metadados do Projeto
  linhas.push("# 1. IDENTIFICAÇÃO DO PROJETO E RASTREABILIDADE TÉCNICA");
  linhas.push(`Arquivo de Origem;${escaparCsv(dados.fileName)}`);
  linhas.push(`Data de Emissão;${escaparCsv(dataFormatada)}`);
  linhas.push(
    `Modelo de IA e Prompt;${escaparCsv(
      `${dados.modeloIa ?? "Gemini 2.5 Flash"} (${dados.versaoPrompt ?? "v1.2"})`,
    )}`,
  );
  linhas.push(
    `Premissas de Obra;Regime: ${dados.premissas.modoCalculo === "sinapi_oficial" ? "SINAPI Oficial" : "Compra / Canteiro"} | ${dados.margemGlobalAtiva ? `Perda Global: ${dados.premissas.margemPerdaPercentual}%` : "Perdas padrão por material"} | Pé-direito: ${dados.premissas.peDireitoM}m`,
  );
  linhas.push(
    `Área Total Bruta (m²);${formatarNumeroCsv(dados.resultado.areaTotalM2)}`,
  );
  linhas.push(
    `Área Total com Perda (m²);${formatarNumeroCsv(dados.resultado.areaComPerdaM2)}`,
  );
  linhas.push("");

  // 2. Quantitativo de Materiais
  linhas.push("# 2. QUANTITATIVO DE MATERIAIS");
  linhas.push(
    "Material;Unidade;Qtd. Projeto;Perda Comercial (%);Qtd. Compra;Confiança;Fonte Normativa;Vigência",
  );
  for (const item of dados.resultado.itens) {
    const mem = item.memoriaEstruturada;
    const { projeto, compra, perdaComercial } = obterQuantidadesItem(item);
    const casas = item.unidade === "m³" ? 4 : 2;
    const confianca = item.confianca
      ? item.confianca === "alta"
        ? "Alta"
        : item.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";
    const fonte = mem?.composicao?.fonte ?? "Não informada";
    const vigencia = mem?.composicao?.dataVigencia ?? "-";

    linhas.push(
      [
        escaparCsv(item.material),
        escaparCsv(item.unidade),
        formatarNumeroCsv(projeto, casas),
        formatarNumeroCsv(perdaComercial * 100),
        formatarNumeroCsv(compra, casas),
        escaparCsv(confianca),
        escaparCsv(fonte),
        escaparCsv(vigencia),
      ].join(";"),
    );
  }
  linhas.push("");

  // 3. Memória de Cálculo Estruturada
  linhas.push("# 3. MEMÓRIA DE CÁLCULO E RASTREABILIDADE DOS MATERIAIS");
  linhas.push(
    "Material;Qtd. Projeto;Qtd. Compra;Unidade;Ambientes de Origem;Pranchas/Páginas;Memória de Cálculo Completa",
  );
  for (const item of dados.resultado.itens) {
    const mem = item.memoriaEstruturada;
    const ambientes = mem?.origem.ambientes.join(", ") || "Todos";
    const paginas = mem?.origem.paginas.join(", ") || "-";
    const { projeto, compra } = obterQuantidadesItem(item);
    const casas = item.unidade === "m³" ? 4 : 2;

    linhas.push(
      [
        escaparCsv(item.material),
        formatarNumeroCsv(projeto, casas),
        formatarNumeroCsv(compra, casas),
        escaparCsv(item.unidade),
        escaparCsv(ambientes),
        escaparCsv(paginas),
        escaparCsv(item.memoria),
      ].join(";"),
    );
  }
  linhas.push("");

  // 4. Ambientes Auditados
  linhas.push("# 4. AMBIENTES AUDITADOS NA PRANCHA");
  linhas.push(
    "Ambiente;Pavimento;Prancha/Página;Área (m²);Confiança;Justificativa",
  );
  for (const amb of dados.ambientes) {
    const confianca = amb.confianca
      ? amb.confianca === "alta"
        ? "Alta"
        : amb.confianca === "media"
          ? "Média"
          : "Baixa"
      : "Alta";
    const area =
      amb.area_m2 !== null ? formatarNumeroCsv(amb.area_m2) : "Não informada";

    linhas.push(
      [
        escaparCsv(amb.nome),
        escaparCsv(amb.pavimento ?? "-"),
        escaparCsv(amb.pagina_origem ?? 1),
        escaparCsv(area),
        escaparCsv(confianca),
        escaparCsv(amb.justificativaConfianca ?? "-"),
      ].join(";"),
    );
  }
  linhas.push("");

  // 5. Inconsistências do Auditor
  if (dados.inconsistencias.length > 0) {
    linhas.push("# 5. INCONSISTÊNCIAS E ALERTAS DO AUDITOR");
    linhas.push("Tipo;Ambiente;Mensagem");
    for (const inc of dados.inconsistencias) {
      linhas.push(
        [
          escaparCsv(inc.tipo),
          escaparCsv(inc.ambiente ?? "-"),
          escaparCsv(inc.mensagem),
        ].join(";"),
      );
    }
  }

  // Adiciona BOM UTF-8 para garantir abertura correta de caracteres especiais no Excel
  return "\uFEFF" + linhas.join("\r\n");
}
