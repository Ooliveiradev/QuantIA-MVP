import type { FiltroResolucaoComposicao } from "@/types/composicao";

/** Identificadores internos: não representam serviços ou insumos SINAPI. */
export const CODIGOS_PREMISSA_ESTRUTURAL = {
  concreto: "QT-CONCRETO-FCK25",
  vigas: "QT-VIGAS-CINTAMENTO",
  pilares: "QT-PILARES-AMARRACAO",
  acoCA50: "QT-ACO-CA50",
  acoCA60: "QT-ACO-CA60",
  formas: "QT-FORMAS-ESTRUTURA",
  laje: "QT-LAJE-TRELICADA",
  concretoCapa: "QT-CONCRETO-CAPA",
  malhaQ61: "QT-MALHA-Q61",
} as const;

export const FONTE_PREMISSA_ESTRUTURAL =
  "Premissa paramétrica QuantIA; sem composição SINAPI homologada para este item";

export function obterParametroEstrutural(
  filtro: FiltroResolucaoComposicao | undefined,
  codigo: string,
) {
  const parametro = filtro?.parametrosProprios?.find(
    (item) => item.codigoComposicao === codigo,
  );
  const validar = (valor: number | undefined, campo: string, maximo = Infinity) => {
    if (valor !== undefined && (!Number.isFinite(valor) || valor < 0 || valor > maximo)) {
      throw new RangeError(`${campo} inválido para ${codigo}`);
    }
    return valor;
  };

  return {
    coeficienteConsumo: validar(parametro?.coeficienteConsumo, "Coeficiente"),
    margemPerda: validar(parametro?.margemPerda, "Margem de perda", 1),
    fonte: parametro ? "Premissa própria do usuário" : FONTE_PREMISSA_ESTRUTURAL,
    descricaoCustomizada: parametro?.descricaoCustomizada,
  };
}
