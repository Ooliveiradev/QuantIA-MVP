/**
 * Funções de geometria pura da edificação (Issue #90 e #91).
 * Código 100% determinístico e independente de materiais ou composições.
 */

/**
 * Arredonda um valor numérico para 2 casas decimais com proteção de ponto flutuante.
 */
export function arredondar2Casas(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Arredonda um valor numérico para 4 casas decimais.
 */
export function arredondar4Casas(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 10_000) / 10_000;
}

/**
 * Estima o perímetro bruto (em metros) de um ambiente ortogonal a partir da sua área em m²:
 * Fórmula paramétrica clássica da construção civil: P = 4 * sqrt(área).
 */
export function estimarPerimetroBruto(areaM2: number): number {
  if (!Number.isFinite(areaM2) || areaM2 <= 0) return 0;
  return arredondar2Casas(4 * Math.sqrt(areaM2));
}

/**
 * Estima a largura total de vãos de portas (em metros) a deduzir do perímetro
 * conforme a tipologia do ambiente (NBR 15250 e padrões da construção civil):
 * - Áreas molhadas/sanitárias e pequenos serviços (banheiro, lavabo, w.c., despensa, depósito): 0,70m (porta P-70).
 * - Ambientes de circulação / corredores / halls: 1,60m (2 vãos de 0,80m).
 * - Demais cômodos (quartos, salas, cozinhas, etc.): 0,80m (porta P-80).
 */
export function estimarVaoPorta(nomeAmbiente?: string | null): number {
  if (!nomeAmbiente) return 0.8;
  const nome = nomeAmbiente.trim().toLowerCase();

  if (
    nome.includes("banheiro") ||
    nome.includes("lavabo") ||
    nome.includes("w.c") ||
    nome.includes("wc") ||
    nome.includes("sanit") ||
    nome.includes("despensa") ||
    nome.includes("depósito") ||
    nome.includes("deposito")
  ) {
    return 0.7;
  }

  if (
    nome.includes("circula") ||
    nome.includes("corredor") ||
    nome.includes("hall")
  ) {
    return 1.6;
  }

  return 0.8;
}

export interface DetalhePerimetroAmbiente {
  nome: string;
  areaM2: number;
  perimetroBrutoM: number;
  vaoPortaM: number;
  perimetroLiquidoM: number;
  paginaOrigem?: number | null;
}

/**
 * Calcula o detalhamento geométrico do perímetro para um ambiente específico.
 * Se informado `vaoPortaCustomM`, prioriza a dedução exata das esquadrias daquele cômodo.
 */
export function calcularPerimetroLiquidoAmbiente(
  nome: string,
  areaM2: number,
  paginaOrigem?: number | null,
  vaoPortaCustomM?: number | null,
): DetalhePerimetroAmbiente {
  const perimetroBrutoM = estimarPerimetroBruto(areaM2);
  const vaoPortaM =
    typeof vaoPortaCustomM === "number" && vaoPortaCustomM >= 0
      ? vaoPortaCustomM
      : estimarVaoPorta(nome);
  const perimetroLiquidoM = arredondar2Casas(
    Math.max(0, perimetroBrutoM - vaoPortaM),
  );

  return {
    nome,
    areaM2,
    perimetroBrutoM,
    vaoPortaM,
    perimetroLiquidoM,
    paginaOrigem,
  };
}

/**
 * Calcula o comprimento linear total de soleiras de granito em portas.
 * Comprimento = soma das larguras de todas as portas (m linear).
 */
export function calcularComprimentoSoleiras(
  largurasPortas: readonly number[],
): number {
  return arredondar2Casas(
    largurasPortas.reduce((acc, l) => acc + (l > 0 ? l : 0), 0),
  );
}

/**
 * Calcula o comprimento linear total de peitoris de granito com pingadeira em janelas.
 * Comprimento unitário = largura da janela + 0,10m (5cm de transpasse lateral para pingadeira).
 */
export function calcularComprimentoPeitoris(
  largurasJanelas: readonly number[],
): number {
  return arredondar2Casas(
    largurasJanelas.reduce((acc, l) => acc + (l > 0 ? l + 0.1 : 0), 0),
  );
}
