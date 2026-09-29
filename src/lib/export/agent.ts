import type {
  ConfiguracaoExportacao,
  DadosExportacao,
  TemaExportacao,
} from "./types";

export interface TemaPaleta {
  primaryHeader: string;
  primaryHeaderText: string;
  subHeader: string;
  subHeaderText: string;
  accent: string;
  accentText: string;
  kpiBackground: string;
  kpiBorder: string;
  zebraLight: string;
  borderColor: string;
  totalRowBg: string;
  textColor: string;
  mutedTextColor: string;
}

export const PALETAS_TEMA: Record<TemaExportacao, TemaPaleta> = {
  navy: {
    primaryHeader: "#0F172A",
    primaryHeaderText: "#FFFFFF",
    subHeader: "#1E293B",
    subHeaderText: "#F8FAFC",
    accent: "#0284C7",
    accentText: "#FFFFFF",
    kpiBackground: "#F1F5F9",
    kpiBorder: "#CBD5E1",
    zebraLight: "#F8FAFC",
    borderColor: "#E2E8F0",
    totalRowBg: "#E2E8F0",
    textColor: "#0F172A",
    mutedTextColor: "#64748B",
  },
  emerald: {
    primaryHeader: "#064E3B",
    primaryHeaderText: "#FFFFFF",
    subHeader: "#047857",
    subHeaderText: "#ECFDF5",
    accent: "#059669",
    accentText: "#FFFFFF",
    kpiBackground: "#ECFDF5",
    kpiBorder: "#A7F3D0",
    zebraLight: "#F0FDF4",
    borderColor: "#D1FAE5",
    totalRowBg: "#D1FAE5",
    textColor: "#064E3B",
    mutedTextColor: "#047857",
  },
  graphite: {
    primaryHeader: "#18181B",
    primaryHeaderText: "#FFFFFF",
    subHeader: "#27272A",
    subHeaderText: "#FAFAFA",
    accent: "#4F46E5",
    accentText: "#FFFFFF",
    kpiBackground: "#F4F4F5",
    kpiBorder: "#D4D4D8",
    zebraLight: "#FAFAFA",
    borderColor: "#E4E4E7",
    totalRowBg: "#E4E4E7",
    textColor: "#18181B",
    mutedTextColor: "#71717A",
  },
};

/**
 * Limpa o nome do arquivo para sugerir um título legível para o projeto.
 */
export function extrairNomeProjeto(fileName: string): string {
  const base = fileName
    .replace(/\.[^/.]+$/, "")
    .replace(/[^a-zA-Z0-9_\- ]/g, " ")
    .replace(/[_\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return base || "Projeto QuantIA";
}

/**
 * Agente Exportador: gera uma configuração inicial inteligente para o projeto.
 */
export function gerarConfiguracaoPadrao(
  dados: DadosExportacao,
): ConfiguracaoExportacao {
  const nomeProjeto = extrairNomeProjeto(dados.fileName);

  return {
    nomeProjeto,
    nomeCliente: "",
    responsavelTecnico: "",
    perfil: "comercial",
    tema: "navy",
    incluirParecerExecutivo: true,
    incluirAbaMemoria: true,
    incluirAbaAmbientes: true,
    incluirAbaInconsistencias: true,
  };
}

/**
 * Agente Exportador: analisa deterministicamente as grandezas, materiais e
 * conformidade para sintetizar um parecer técnico executivo personalizado.
 */
export function gerarParecerExecutivo(
  dados: DadosExportacao,
  config?: Partial<ConfiguracaoExportacao>,
): string {
  const totalAmbientes = dados.ambientes.length;
  const areaBruta = dados.resultado.areaTotalM2.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const areaComPerda = dados.resultado.areaComPerdaM2.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const margem = dados.premissas.margemPerdaPercentual;
  const totalItens = dados.resultado.itens.length;
  const peDireito = dados.premissas.peDireitoM.toFixed(2);

  const perfil = config?.perfil ?? "comercial";

  // Identifica principais materiais
  const principaisMateriais = dados.resultado.itens
    .slice(0, 3)
    .map((i) => i.material)
    .join(", ");

  let sintesePerfil: string;
  if (perfil === "comercial") {
    sintesePerfil = `Levantamento executivo elaborado para apresentação comercial, contemplando ${totalAmbientes} ambiente(s) com área total de ${areaBruta} m² (${areaComPerda} m² com margem de segurança de ${margem}%). Principais insumos: ${principaisMateriais || "acabamentos padronizados"}.`;
  } else if (perfil === "tecnico") {
    sintesePerfil = `Levantamento analítico de quantitativos com pé-direito de referência de ${peDireito} m e ${totalItens} insumo(s) quantificado(s). Índices de perda e consumos compatibilizados com composições SINAPI e TCPO PINI, com fórmulas paramétricas ativas.`;
  } else {
    const totalInconsistencias = dados.inconsistencias.length;
    const situacaoAuditoria =
      totalInconsistencias > 0
        ? `A auditoria automática identificou ${totalInconsistencias} apontamento(s) que requer(em) atenção do responsável técnico.`
        : "Auditoria de conformidade sem divergências detectadas em relação às cotas e pranchas analisadas.";
    sintesePerfil = `Relatório de rastreabilidade e auditoria geométrica para ${totalAmbientes} ambiente(s). ${situacaoAuditoria}`;
  }

  return sintesePerfil;
}
