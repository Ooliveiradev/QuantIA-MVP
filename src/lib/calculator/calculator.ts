import type { Ambiente, Esquadria } from "@/types/extraction";
import type {
  PremissasEstruturaisConfirmadas,
  ResultadoCalculo,
} from "@/types/calculo";
import type { ScopeItemId } from "@/types/scope";
import type { ExtracaoMultiDocumento } from "@/types/multidocumento";
import type { FiltroResolucaoComposicao } from "@/types/composicao";
import { quantificarGrandezas } from "@/lib/quantificador/quantificador";
import { aplicarComposicoes } from "@/lib/composicoes/compositor";

/**
 * Opções de parametrização do motor de cálculo de quantitativos.
 */
export interface OpcoesCalculo {
  readonly scopeItemIds?: readonly ScopeItemId[];
  /** Margem de perda global configurável (ex: 0.10 para 10%), sobrescrevendo a perda padrão (Issue #132). */
  readonly margemPerdaGlobal?: number;
  /** Pé-direito padrão em metros (default: 2.70m) (Issue #132). */
  readonly peDireitoM?: number;
  /** Quadro de esquadrias da prancha para dedução precisa de vãos de paredes. */
  readonly esquadrias?: readonly Esquadria[];
  /** Regime orçamentário: Oficial SINAPI (perda zero no takeoff) ou Compra/Canteiro (perdas TCPO). */
  readonly modoCalculo?: import("@/types/calculo").ModoCalculo;
  /** Critério de dedução de vãos: SINAPI/TCPO 2,00m² ou integral 100%. */
  readonly criterioDescontoVaos?: "sinapi_normativo" | "integral";
  readonly premissasEstruturais?: PremissasEstruturaisConfirmadas;
  readonly multiDocumento?: ExtracaoMultiDocumento;
  readonly filtroResolucao?: FiltroResolucaoComposicao;
  readonly areaAlvenariaLiquidaM2?: number;
  readonly areaFachadaLiquidaM2?: number;
  readonly areaRevestimentoParedeM2?: number;
  readonly incluirSoleirasGranito?: boolean;
  readonly incluirPeitorisGranito?: boolean;
}

/**
 * Fachada do Motor de Cálculo (Issues #90 e #91):
 * Encaminha o fluxo de forma determinística pelos agentes especializados:
 * 1. Agente Quantificador (src/lib/quantificador): gera grandezas físicas puras (m², m, m³, un).
 * 2. Agente de Composições (src/lib/composicoes): aplica perdas e índices SINAPI / TCPO.
 *
 * Mantém 100% de compatibilidade retroativa com a API pública e suíte de testes.
 */
export function calcularQuantitativos(
  ambientes: Ambiente[],
  opcoes?: OpcoesCalculo,
): ResultadoCalculo {
  const grandezas = quantificarGrandezas(ambientes, {
    peDireitoM: opcoes?.peDireitoM,
    esquadrias: opcoes?.esquadrias,
    estrutural: opcoes?.multiDocumento?.estrutural,
    eletrico: opcoes?.multiDocumento?.eletrico,
    hidrossanitario: opcoes?.multiDocumento?.hidrossanitario,
  });

  return aplicarComposicoes(
    grandezas,
    {
      scopeItemIds: opcoes?.scopeItemIds,
      margemPerdaGlobal: opcoes?.margemPerdaGlobal,
      peDireitoM: opcoes?.peDireitoM,
      esquadrias: opcoes?.esquadrias,
      totalAmbientesInformados: ambientes.length,
      modoCalculo: opcoes?.modoCalculo,
      criterioDescontoVaos: opcoes?.criterioDescontoVaos,
      premissasEstruturais: opcoes?.premissasEstruturais,
      filtroResolucao: opcoes?.filtroResolucao,
      areaAlvenariaLiquidaM2: opcoes?.areaAlvenariaLiquidaM2,
      areaFachadaLiquidaM2: opcoes?.areaFachadaLiquidaM2,
      areaRevestimentoParedeM2: opcoes?.areaRevestimentoParedeM2,
      incluirSoleirasGranito: opcoes?.incluirSoleirasGranito,
      incluirPeitorisGranito: opcoes?.incluirPeitorisGranito,
    },
    ambientes,
  );
}

export { quantificarGrandezas } from "@/lib/quantificador/quantificador";
export { aplicarComposicoes } from "@/lib/composicoes/compositor";
export { calcularEstruturaParametrica } from "@/lib/calculator/estrutura";
export { calcularLajeTrelicada } from "@/lib/calculator/laje";
