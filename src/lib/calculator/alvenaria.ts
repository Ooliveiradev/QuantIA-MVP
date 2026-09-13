import type { ItemCalculo, ModoCalculo } from "@/types/calculo";
import type { Esquadria } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import {
  arredondar2Casas,
  arredondar4Casas,
} from "@/lib/quantificador/geometria";
import { calcularAreaLiquidaParedes } from "@/lib/calculator/paredes";

export interface OpcoesAlvenaria {
  exigirItensZeradosSeVazio?: boolean;
  incluirInsumosBasicos?: boolean;
}

/**
 * Extrai páginas de origem dos ambientes para memória auditável.
 */
function extrairPaginasAmbientes(
  ambientes: readonly AmbienteParaRodape[],
): number[] {
  const paginas = Array.from(
    new Set(
      ambientes
        .map((a) => a.pagina_origem)
        .filter(
          (p): p is number => typeof p === "number" && Number.isFinite(p),
        ),
    ),
  ).sort((a, b) => a - b);
  return paginas.length > 0 ? paginas : [1];
}

function criarItemVazioAlvenaria(
  material: Material,
  codigoSinapi: string,
  modoCalculo: ModoCalculo,
  unidadeBase: string,
  consumoPorUnidade: number,
  unidadeConsumo: string,
  mensagem: string,
): ItemCalculo {
  return {
    material: material.material,
    unidade: material.unidade,
    quantidade: 0,
    quantidadeProjeto: 0,
    quantidadeCompra: 0,
    modoCalculo,
    memoria: mensagem,
    memoriaEstruturada: {
      origem: {
        ambientes: [],
        paginas: [],
        classeDado: "derivado",
      },
      grandezaBase: 0,
      unidadeBase,
      perdaAplicadaPercentual: 0,
      grandezaComPerda: 0,
      quantidadeProjeto: 0,
      quantidadeCompra: 0,
      modoCalculo,
      composicao: {
        fonte: material.fonte,
        codigo: codigoSinapi,
        descricao: material.material,
        consumoPorUnidade,
        unidadeConsumo,
        dataVigencia: material.dataAtualizacao,
      },
      textoFormatado: mensagem,
    },
    confianca: "alta",
  };
}

/**
 * Motor determinístico de Alvenaria e Argamassa Volumétrica de Assentamento de Blocos por Junta:
 * Referências normativas:
 * - Caixa/SINAPI 89044: Alvenaria de vedação de blocos cerâmicos furados 9x19x19cm com argamassa traço 1:2:8 (cimento, cal e areia média) com preparo mecânico (m²).
 * - TCPO PINI (14ª Edição): Fórmulas de consumo volumétrico de junta de argamassa (junta de 10mm a 15mm, padrão 12mm):
 *   - Consumo de blocos 9x19x19cm: 25 un/m² de alvenaria líquida.
 *   - Consumo de argamassa de assentamento: 0,015 m³/m² de alvenaria líquida (15 L/m²).
 *   - Decomposição analítica da argamassa traço 1:2:8:
 *     - Cimento CP-II: 3,75 kg/m²
 *     - Cal hidratada CH-I: 2,40 kg/m²
 *     - Areia média: 0,020 m³/m²
 * - Dedução normativa de vãos SINAPI/TCPO (regra dos 2,00m² para portas e janelas).
 */
export function calcularAlvenariaBlocos(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
  opcoesAlvenaria?: OpcoesAlvenaria,
): ItemCalculo[] {
  const matAlvenaria = MATERIAIS.ALVENARIA_VEDACAO;
  const matBloco = MATERIAIS.BLOCO_CERAMICO_9X19X19;
  const matArgamassa = MATERIAIS.ARGAMASSA_ASSENTAMENTO_ALVENARIA;

  if (ambientes.length === 0) {
    if (opcoesAlvenaria?.exigirItensZeradosSeVazio) {
      const msg =
        (totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para quantificação de alvenaria."
          : "Nenhum ambiente com área informada para aplicação de alvenaria.";
      return [
        criarItemVazioAlvenaria(
          matAlvenaria,
          "89044",
          modoCalculo,
          "m²",
          1,
          "m²",
          msg,
        ),
        criarItemVazioAlvenaria(
          matBloco,
          "89044",
          modoCalculo,
          "un",
          25,
          "un/m²",
          msg,
        ),
        criarItemVazioAlvenaria(
          matArgamassa,
          "89044",
          modoCalculo,
          "m³",
          0.015,
          "m³/m²",
          msg,
        ),
      ];
    }
    return [];
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(
    ambientes,
    peDireitoM,
    esquadrias,
    criterioDesconto,
  );

  const nomesAmbientes = ambientes.map((a) => a.nome);
  const paginas = extrairPaginasAmbientes(ambientes);
  const confianca = esquadrias && esquadrias.length > 0 ? "alta" : "media";

  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² segundo norma SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam requadração)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos excedentes a 2,00m² (${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"})`;

  // 1. Alvenaria de Vedação (m²)
  const perdaAlvenaria =
    margemPerdaGlobal !== undefined
      ? margemPerdaGlobal
      : matAlvenaria.perdaPadrao; // 8% TCPO
  const percPerdaAlvenaria = arredondar2Casas(perdaAlvenaria * 100);
  const qtdProjetoAlvenaria = areaLiquidaM2;
  const qtdCompraAlvenaria = arredondar2Casas(
    areaLiquidaM2 * (1 + perdaAlvenaria),
  );
  const qtdAlvenaria =
    modoCalculo === "sinapi_oficial" ? qtdProjetoAlvenaria : qtdCompraAlvenaria;

  const detalheModoAlvenaria =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoAlvenaria)}m². `
      : `+ ${formatarNumeroPtBr(percPerdaAlvenaria, 0)}% de perda canteiro = ${formatarNumeroPtBr(qtdCompraAlvenaria)}m² de ${matAlvenaria.material}. `;

  const textoAlvenaria =
    `Área bruta de paredes [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
    `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
    `${formatarNumeroPtBr(areaLiquidaM2)}m² de alvenaria líquida. ` +
    detalheModoAlvenaria +
    `Fonte do índice: ${matAlvenaria.fonte} (atualizado em ${matAlvenaria.dataAtualizacao}).`;

  const itemAlvenaria: ItemCalculo = {
    material: matAlvenaria.material,
    unidade: matAlvenaria.unidade,
    quantidade: qtdAlvenaria,
    quantidadeProjeto: qtdProjetoAlvenaria,
    quantidadeCompra: qtdCompraAlvenaria,
    modoCalculo,
    memoria: textoAlvenaria,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: areaLiquidaM2,
      unidadeBase: "m²",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaAlvenaria,
      grandezaComPerda: qtdAlvenaria,
      quantidadeProjeto: qtdProjetoAlvenaria,
      quantidadeCompra: qtdCompraAlvenaria,
      modoCalculo,
      composicao: {
        fonte: matAlvenaria.fonte,
        codigo: "89044",
        descricao: matAlvenaria.material,
        consumoPorUnidade: 1,
        unidadeConsumo: "m²",
        dataVigencia: matAlvenaria.dataAtualizacao,
      },
      textoFormatado: textoAlvenaria,
    },
    confianca,
  };

  // 2. Bloco Cerâmico Furado 9x19x19cm (un) [25 un/m²]
  const perdaBloco =
    margemPerdaGlobal !== undefined ? margemPerdaGlobal : matBloco.perdaPadrao; // 8% TCPO
  const percPerdaBloco = arredondar2Casas(perdaBloco * 100);
  const qtdProjetoBloco = arredondar2Casas(areaLiquidaM2 * 25);
  const qtdCompraBloco = arredondar2Casas(qtdProjetoBloco * (1 + perdaBloco));
  const qtdBloco =
    modoCalculo === "sinapi_oficial" ? qtdProjetoBloco : qtdCompraBloco;

  const detalheModoBloco =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoBloco)} un (25 un/m²). `
      : `+ ${formatarNumeroPtBr(percPerdaBloco, 0)}% de quebra/transporte = ${formatarNumeroPtBr(qtdCompraBloco)} un. `;

  const textoBloco =
    `Área líquida de alvenaria (${formatarNumeroPtBr(areaLiquidaM2)}m²) × 25 un/m² = ` +
    `${formatarNumeroPtBr(qtdProjetoBloco)} un de blocos cerâmicos 9x19x19cm. ` +
    detalheModoBloco +
    `Fonte do índice: ${matBloco.fonte} (atualizado em ${matBloco.dataAtualizacao}).`;

  const itemBloco: ItemCalculo = {
    material: matBloco.material,
    unidade: matBloco.unidade,
    quantidade: qtdBloco,
    quantidadeProjeto: qtdProjetoBloco,
    quantidadeCompra: qtdCompraBloco,
    modoCalculo,
    memoria: textoBloco,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: qtdProjetoBloco,
      unidadeBase: "un",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaBloco,
      grandezaComPerda: qtdBloco,
      quantidadeProjeto: qtdProjetoBloco,
      quantidadeCompra: qtdCompraBloco,
      modoCalculo,
      composicao: {
        fonte: matBloco.fonte,
        codigo: "89044",
        descricao: matBloco.material,
        consumoPorUnidade: 25,
        unidadeConsumo: "un/m²",
        dataVigencia: matBloco.dataAtualizacao,
      },
      textoFormatado: textoBloco,
    },
    confianca,
  };

  // 3. Argamassa de Assentamento Traço 1:2:8 (Junta 12mm) (m³) [0,015 m³/m²]
  const perdaArgamassa =
    margemPerdaGlobal !== undefined
      ? margemPerdaGlobal
      : matArgamassa.perdaPadrao; // 10% TCPO
  const percPerdaArgamassa = arredondar2Casas(perdaArgamassa * 100);
  const qtdProjetoArgamassa = arredondar4Casas(areaLiquidaM2 * 0.015);
  const qtdCompraArgamassa = arredondar4Casas(
    qtdProjetoArgamassa * (1 + perdaArgamassa),
  );
  const qtdArgamassa =
    modoCalculo === "sinapi_oficial"
      ? qtdProjetoArgamassa
      : qtdCompraArgamassa;

  const cimentoKg = arredondar2Casas(areaLiquidaM2 * 3.75);
  const calKg = arredondar2Casas(areaLiquidaM2 * 2.4);
  const areiaM3 = arredondar4Casas(areaLiquidaM2 * 0.02);

  const detalheModoArgamassa =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjetoArgamassa, 3)}m³. `
      : `+ ${formatarNumeroPtBr(percPerdaArgamassa, 0)}% de perda canteiro = ${formatarNumeroPtBr(qtdCompraArgamassa, 3)}m³. `;

  const textoArgamassa =
    `Área líquida de alvenaria (${formatarNumeroPtBr(areaLiquidaM2)}m²) × 0,015 m³/m² (junta de 12mm) = ` +
    `${formatarNumeroPtBr(qtdProjetoArgamassa, 3)}m³ de argamassa traço 1:2:8 [decomposição: ` +
    `${formatarNumeroPtBr(cimentoKg)}kg de cimento CP-II, ${formatarNumeroPtBr(calKg)}kg de cal CH-I e ${formatarNumeroPtBr(areiaM3, 3)}m³ de areia média]. ` +
    detalheModoArgamassa +
    `Fonte do índice: ${matArgamassa.fonte} (atualizado em ${matArgamassa.dataAtualizacao}).`;

  const itemArgamassa: ItemCalculo = {
    material: matArgamassa.material,
    unidade: matArgamassa.unidade,
    quantidade: qtdArgamassa,
    quantidadeProjeto: qtdProjetoArgamassa,
    quantidadeCompra: qtdCompraArgamassa,
    modoCalculo,
    memoria: textoArgamassa,
    memoriaEstruturada: {
      origem: {
        ambientes: nomesAmbientes,
        paginas,
        classeDado: "derivado",
      },
      grandezaBase: qtdProjetoArgamassa,
      unidadeBase: "m³",
      perdaAplicadaPercentual:
        modoCalculo === "sinapi_oficial" ? 0 : percPerdaArgamassa,
      grandezaComPerda: qtdArgamassa,
      quantidadeProjeto: qtdProjetoArgamassa,
      quantidadeCompra: qtdCompraArgamassa,
      modoCalculo,
      composicao: {
        fonte: matArgamassa.fonte,
        codigo: "89044",
        descricao: matArgamassa.material,
        consumoPorUnidade: 0.015,
        unidadeConsumo: "m³/m²",
        dataVigencia: matArgamassa.dataAtualizacao,
      },
      textoFormatado: textoArgamassa,
    },
    confianca,
  };

  return [itemAlvenaria, itemBloco, itemArgamassa];
}
