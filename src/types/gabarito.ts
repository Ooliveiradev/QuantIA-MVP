import type { Ambiente } from "@/types/extraction";
import type { ItemCalculo } from "@/types/calculo";

/**
 * Formato do `gabarito.json` — o quantitativo que um profissional levantou para
 * um projeto do dataset de validação (Etapa 1 do roadmap, issue #70).
 *
 * Espelha os tipos canônicos do código de propósito, para que o gabarito entre
 * direto no comparador sem conversão: `ambientes` é a saída esperada do Agente
 * Extrator, `resultado` é a saída esperada do Motor de Cálculo.
 */

/** Item do quantitativo profissional. Sem `memoria`: o comparador confronta números. */
export type ItemGabarito = Omit<ItemCalculo, "memoria">;

/**
 * Índices que o profissional realmente usou.
 *
 * É o campo que separa as duas fontes de erro. Se o orçamentista adotou 10% de
 * perda e o QuantIA usa 8%, o quantitativo final diverge **mesmo com a IA lendo
 * a planta perfeitamente** — e sem este registro a divergência seria debitada do
 * Agente Extrator, quando na verdade é da biblioteca de materiais.
 */
export interface IndicesDoProfissional {
  percentual_perda: number;
  consumo_argamassa_kg_m2: number;
  consumo_rejunte_kg_m2: number;
  /** Justificativa dos índices adotados (formato da peça, recorte, tabela de origem). */
  observacao?: string;
}

export interface Gabarito {
  projeto: string;
  ambientes: Ambiente[];
  resultado: {
    areaTotalM2: number;
    areaComPerdaM2: number;
    itens: ItemGabarito[];
  };
  indices_do_profissional: IndicesDoProfissional;
}
