import type { ItemCalculo, ModoCalculo } from "@/types/calculo";
import type { Esquadria } from "@/types/extraction";
import type { Material } from "@/types/material";
import type { AmbienteParaRodape } from "@/lib/calculator/perimetro";
import { MATERIAIS } from "@/lib/calculator/composicoes";
import { formatarNumeroPtBr } from "@/lib/calculator/format";
import { arredondar2Casas } from "@/lib/quantificador/geometria";

export interface OpcoesFachada {
  /** Área líquida externa já medida, com vãos descontados. */
  areaFachadaInformadaM2?: number;
  exigirItensZeradosSeVazio?: boolean;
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
    confianca: "baixa",
  };
}

/**
 * Motor determinístico de Fachadas e Áreas Externas (Chapisco, Emboço com Hidrófugo e Pintura Externa):
 * Referências normativas:
 * - Caixa/SINAPI 87878: Chapisco convencional aplicado em alvenaria de fachada (m²).
 * - Caixa/SINAPI 87530: Emboço para fachada externa com argamassa traço 1:1:6 com aditivo impermeabilizante/hidrófugo (m²).
 * - Caixa/SINAPI 90107: Pintura acrílica externa em 2 demãos para fachadas e áreas externas (m²).
 * - NBR 13749, NBR 7200 e TCPO PINI (perda de canteiro recomendada: 10%).
 * - Requer medição líquida explícita da fachada; nomes de ambientes não definem a envoltória externa.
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
  void ambientes;

  const areaConfirmada = opcoesFachada?.areaFachadaInformadaM2;

  if (
    areaConfirmada === undefined ||
    !Number.isFinite(areaConfirmada) ||
    areaConfirmada <= 0
  ) {
    if (opcoesFachada?.exigirItensZeradosSeVazio) {
      const msg =
        (totalDeAmbientes ?? 0) === 0
          ? "Nenhum ambiente informado no projeto para quantificação de fachada."
          : "Área líquida da fachada externa não informada; nomes de cômodos não determinam a envoltória da edificação.";
      return [
        criarItemVazioFachada(matChapisco, "87878", modoCalculo, msg),
        criarItemVazioFachada(matEmboco, "87530", modoCalculo, msg),
        criarItemVazioFachada(matPintura, "90107", modoCalculo, msg),
      ];
    }
    return [];
  }

  // O valor informado já deve conter o desconto de todos os vãos.
  const areaLiquidaM2 = arredondar2Casas(areaConfirmada);
  void peDireitoM;
  void esquadrias;
  void criterioDesconto;

  const perdaEfetiva =
    margemPerdaGlobal !== undefined
      ? margemPerdaGlobal
      : matChapisco.perdaPadrao; // 0.10 (10% TCPO)
  const percentualPerda = arredondar2Casas(perdaEfetiva * 100);

  const qtdProjeto = areaLiquidaM2;
  const qtdCompra = arredondar2Casas(areaLiquidaM2 * (1 + perdaEfetiva));
  const quantidade = modoCalculo === "sinapi_oficial" ? qtdProjeto : qtdCompra;

  const avisoCustom =
    perdaEfetiva !== matChapisco.perdaPadrao
      ? " (premissa de obra configurada)"
      : "";

  const detalheModo =
    modoCalculo === "sinapi_oficial"
      ? `Takeoff Líquido Oficial SINAPI: ${formatarNumeroPtBr(qtdProjeto)}m² (perdas embutidas na composição oficial). `
      : `+ ${formatarNumeroPtBr(percentualPerda, 0)}% de perda canteiro${avisoCustom} = ${formatarNumeroPtBr(qtdCompra)}m². `;

  const nomesAmbientes = ["Fachada externa"];
  const paginas: number[] = [];
  const confianca = "media";

  const criarItem = (mat: Material, codigoSinapi: string): ItemCalculo => {
    const textoFormatado =
      `Área líquida da fachada externa informada pelo usuário: ${formatarNumeroPtBr(areaLiquidaM2)}m², com vãos já descontados. ` +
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
          classeDado: "informado_usuario",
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
