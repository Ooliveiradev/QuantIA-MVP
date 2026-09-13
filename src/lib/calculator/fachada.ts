import type { ItemCalculo, ModoCalculo } from "@/types/calculo";
import type { Esquadria } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import { isAmbienteExterno } from "@/lib/calculator/acabamento";
import { arredondar2Casas } from "@/lib/quantificador/geometria";
import { normalizarTexto } from "@/lib/texto";
import { calcularAreaLiquidaParedes } from "@/lib/calculator/paredes";

export interface OpcoesFachada {
  perimetroExternoM?: number;
  areaFachadaInformadaM2?: number;
  exigirItensZeradosSeVazio?: boolean;
}

/**
 * Extrai os números das páginas de origem dos ambientes para rastreabilidade auditável.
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

function criarItemVazioFachada(
  material: Material,
  codigoSinapi: string,
  modoCalculo: ModoCalculo,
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
      unidadeBase: "m²",
      perdaAplicadaPercentual: 0,
      grandezaComPerda: 0,
      quantidadeProjeto: 0,
      quantidadeCompra: 0,
      modoCalculo,
      composicao: {
        fonte: material.fonte,
        codigo: codigoSinapi,
        descricao: material.material,
        consumoPorUnidade: material.consumoPorUnidade,
        unidadeConsumo: "m²",
        dataVigencia: material.dataAtualizacao,
      },
      textoFormatado: mensagem,
    },
    confianca: "alta",
  };
}

/**
 * Motor determinístico de Fachadas e Áreas Externas (Chapisco, Emboço com Hidrófugo e Pintura Externa):
 * Referências normativas:
 * - Caixa/SINAPI 87878: Chapisco convencional aplicado em alvenaria de fachada (m²).
 * - Caixa/SINAPI 87530: Emboço para fachada externa com argamassa traço 1:1:6 com aditivo impermeabilizante/hidrófugo (m²).
 * - Caixa/SINAPI 90107: Pintura acrílica externa em 2 demãos para fachadas e áreas externas (m²).
 * - NBR 13749, NBR 7200 e TCPO PINI (perda de canteiro recomendada: 10%).
 * - Dedução normativa de vãos SINAPI/TCPO (regra dos 2,00m² para vãos de sacadas, terraços e fachadas).
 */
export function calcularFachadaExterna(
  ambientes: readonly AmbienteParaRodape[],
  peDireitoM: number = 2.7,
  esquadrias?: readonly Esquadria[],
  margemPerdaGlobal?: number,
  totalDeAmbientes?: number,
  modoCalculo: ModoCalculo = "compra_canteiro",
  criterioDesconto: "sinapi_normativo" | "integral" = "sinapi_normativo",
  opcoesFachada?: OpcoesFachada,
): ItemCalculo[] {
  const matChapisco = MATERIAIS.CHAPISCO_FACHADA;
  const matEmboco = MATERIAIS.EMBOCO_FACHADA_HIDROFUGO;
  const matPintura = MATERIAIS.PINTURA_EXTERNA_FACHADA;

  const ambientesExternos = ambientes.filter((a) =>
    isAmbienteExterno(a.nome),
  );

  // Se não houver ambientes externos identificados
  if (ambientesExternos.length === 0) {
    if (opcoesFachada?.exigirItensZeradosSeVazio) {
      const msg =
        (totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para quantificação de fachada."
          : "Nenhum ambiente externo (varanda, sacada, terraço, etc.) identificado no projeto para aplicação de fachada externa.";
      return [
        criarItemVazioFachada(matChapisco, "87878", modoCalculo, msg),
        criarItemVazioFachada(matEmboco, "87530", modoCalculo, msg),
        criarItemVazioFachada(matPintura, "90107", modoCalculo, msg),
      ];
    }
    return [];
  }

  // Filtragem de esquadrias vinculadas aos ambientes externos
  let esquadriasExternas: readonly Esquadria[] | undefined;
  if (esquadrias && esquadrias.length > 0) {
    const temEsquadriaComAmbiente = esquadrias.some((e) => Boolean(e.ambiente));
    if (temEsquadriaComAmbiente) {
      esquadriasExternas = esquadrias.filter(
        (e) =>
          e.ambiente &&
          (isAmbienteExterno(e.ambiente) ||
            ambientesExternos.some(
              (a) => normalizarTexto(a.nome) === normalizarTexto(e.ambiente!),
            )),
      );
    } else if (ambientes.length === ambientesExternos.length) {
      esquadriasExternas = esquadrias;
    } else {
      esquadriasExternas = undefined;
    }
  }

  const {
    areaBrutaM2,
    areaVaosM2,
    areaVaosBrutaM2,
    areaDescontoNormativoM2,
    areaLiquidaM2,
    origemVaos,
  } = calcularAreaLiquidaParedes(
    ambientesExternos,
    peDireitoM,
    esquadriasExternas,
    criterioDesconto,
  );

  const perdaEfetiva =
    margemPerdaGlobal !== undefined
      ? margemPerdaGlobal
      : matChapisco.perdaPadrao; // 0.10 (10% TCPO)
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  const qtdProjeto = areaLiquidaM2;
  const qtdCompra = arredondar2Casas(areaLiquidaM2 * (1 + perdaEfetiva));
  const quantidade =
    modoCalculo === "sinapi_oficial" ? qtdProjeto : qtdCompra;

  const descontoEfetivoM2 =
    criterioDesconto === "integral" ? areaVaosM2 : areaDescontoNormativoM2;

  const descOrigemVaos =
    descontoEfetivoM2 === 0 && areaVaosBrutaM2 > 0
      ? `dedução de 0,00m² segundo norma SINAPI/TCPO (${formatarNumeroPtBr(areaVaosBrutaM2)}m² de vãos ≤ 2,00m² compensam requadração)`
      : `deduzindo ${formatarNumeroPtBr(descontoEfetivoM2)}m² de vãos excedentes a 2,00m² (${origemVaos === "quadro_esquadrias" ? "quadro de esquadrias" : "estimativa paramétrica"})`;

  const avisoCustom =
    perdaEfetiva !== matChapisco.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjeto)}m² (perdas embutidas na composição oficial). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda canteiro${avisoCustom} = ${formatarNumeroPtBr(qtdCompra)}m². `;

  const nomesAmbientes = ambientesExternos.map((a) => a.nome);
  const paginas = extrairPaginasAmbientes(ambientesExternos);
  const confianca =
    esquadriasExternas && esquadriasExternas.length > 0 ? "alta" : "media";

  const criarItem = (
    mat: Material,
    codigoSinapi: string,
  ): ItemCalculo => {
    const textoFormatado =
      `Área bruta de paredes externas (${nomesAmbientes.join(", ")}) [perímetro total × pé-direito ${formatarNumeroPtBr(peDireitoM)}m] = ` +
      `${formatarNumeroPtBr(areaBrutaM2)}m² - ${descOrigemVaos} = ` +
      `${formatarNumeroPtBr(areaLiquidaM2)}m² de área líquida de fachada. ` +
      detalheModo +
      `Fonte do índice: ${mat.fonte} (atualizado em ${mat.dataAtualizacao}).`;

    return {
      material: mat.material,
      unidade: mat.unidade,
      quantidade,
      quantidadeProjeto: qtdProjeto,
      quantidadeCompra: qtdCompra,
      modoCalculo,
      memoria: textoFormatado,
      memoriaEstruturada: {
        origem: {
          ambientes: nomesAmbientes,
          paginas,
          classeDado: "derivado",
        },
        grandezaBase: areaLiquidaM2,
        unidadeBase: "m²",
        perdaAplicadaPercentual:
          modoCalculo === "sinapi_oficial" ? 0 : percentualPerda,
        grandezaComPerda: quantidade,
        quantidadeProjeto: qtdProjeto,
        quantidadeCompra: qtdCompra,
        modoCalculo,
        composicao: {
          fonte: mat.fonte,
          codigo: codigoSinapi,
          descricao: mat.material,
          consumoPorUnidade: mat.consumoPorUnidade,
          unidadeConsumo: "m²",
          dataVigencia: mat.dataAtualizacao,
        },
        textoFormatado,
      },
      confianca,
    };
  };

  return [
    criarItem(matChapisco, "87878"),
    criarItem(matEmboco, "87530"),
    criarItem(matPintura, "90107"),
  ];
}
