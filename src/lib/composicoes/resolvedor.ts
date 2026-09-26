import type {
  Composicao,
  ComposicaoResolvida,
  FiltroResolucaoComposicao,
  ParametroProprioUsuario,
} from "@/types/composicao";
import { BANCO_COMPOSICOES_SINAPI } from "./catalogo/sinapi-database";

export const MAPEAMENTO_SERVICO_SINAPI: Record<string, string> = {
  porcelanato: "87251",
  ceramica: "87251",
  laminado: "92396",
  vinilico: "92396",
  rodape: "88648",
  emboco: "87530",
  reboco: "87530",
  pintura: "88489",
  chapisco: "87878",
  alvenaria: "89170",
  porta: "90842",
  janela: "94559",
  concreto: "94970",
  aco: "92762",
  armacao: "92762",
  forma: "92412",
  ponto_eletrico: "91946",
  tomada: "91946",
  eletroduto: "91834",
  cabo_eletrico: "91926",
  tubo_esgoto: "89714",
  tubo_agua_fria: "89356",
};

/**
 * Motor de Resolução Temporal e Precedência de Composições (Issue #85).
 * Resolve a composição analítica aplicável com base na data de vigência do orçamento
 * e aplica sobreposição de parâmetros próprios configurados pelo usuário.
 */
export function resolverComposicao(
  codigoOuServico: string,
  filtro?: FiltroResolucaoComposicao,
  bancoPersonalizado?: readonly Composicao[],
): ComposicaoResolvida | null {
  const chave = codigoOuServico.toLowerCase().trim();
  const codigo = MAPEAMENTO_SERVICO_SINAPI[chave] ?? codigoOuServico.trim();

  const banco = bancoPersonalizado ?? BANCO_COMPOSICOES_SINAPI;
  const candidatos = banco.filter((c) => c.codigo === codigo);

  if (candidatos.length === 0) {
    return null;
  }

  // 1. Filtragem por Estado (UF), com fallback para "GERAL"
  const estadoAlvo = (filtro?.estadoUF || "GERAL").toUpperCase().trim();
  const candidatosDoEstado = candidatos.filter(
    (c) => c.estado === estadoAlvo || c.estado === "GERAL",
  );
  const pool = candidatosDoEstado;
  if (pool.length === 0) return null;

  // 2. Resolução Temporal por Data de Referência (dataVigencia <= dataReferencia)
  const dataRef = filtro?.dataReferencia || new Date().toISOString().slice(0, 10);
  const compativeis = pool.filter((c) => c.dataVigencia <= dataRef);
  if (compativeis.length === 0) return null;

  // Ordena decrescente por dataVigencia para obter a versão vigente mais recente
  const ordenados = compativeis.slice().sort((a, b) =>
    b.dataVigencia.localeCompare(a.dataVigencia),
  );

  const base = ordenados[0];

  // 3. Verificação de Precedência: Parâmetros Próprios do Usuário
  const parametroProprio: ParametroProprioUsuario | undefined =
    filtro?.parametrosProprios?.find(
      (p) => p.codigoComposicao === codigo || p.codigoComposicao === chave,
    );

  if (parametroProprio) {
    const composicaoCustomizada: Composicao = {
      ...base,
      fonte: "proprio",
      descricao: parametroProprio.descricaoCustomizada || `${base.descricao} (Ajustado pelo Usuário)`,
      insumos: base.insumos.map((insumo) => ({
        ...insumo,
        coeficiente: parametroProprio.coeficienteConsumo ?? insumo.coeficiente,
        perdaPadrao: parametroProprio.margemPerda ?? insumo.perdaPadrao,
      })),
    };

    return {
      composicao: composicaoCustomizada,
      ehParametroProprio: true,
      procedenciaExplicativa: `Composição Própria do Usuário (sobrescreve SINAPI ${codigo} vigência ${base.versao})`,
      versaoUtilizada: `${base.versao}-custom`,
      dataVigenciaUtilizada: base.dataVigencia,
    };
  }

  return {
    composicao: base,
    ehParametroProprio: false,
    procedenciaExplicativa: `SINAPI / Caixa Composição Oficial ${codigo} (vigência ${base.versao})`,
    versaoUtilizada: base.versao,
    dataVigenciaUtilizada: base.dataVigencia,
  };
}
