import type { Material } from "@/types/material";
import {
  PERDA_PADRAO_REVESTIMENTO,
  REVESTIMENTOS_CADASTRADOS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";

/**
 * Traduz o `tipo_acabamento_informado` extraído da planta — texto livre, escrito
 * por um projetista, não por um sistema — no material correspondente da
 * biblioteca (issue #72).
 *
 * Até aqui esse campo era extraído e descartado: `calcularQuantitativos()` lia
 * apenas `nome` e `area_m2`, e por isso a tabela mostrava "Piso" genérico em vez
 * de "Porcelanato 90x90".
 */

/** Marcas de acentuação separadas pela decomposição NFD (U+0300–U+036F). */
const ACENTOS_COMBINANTES = /[̀-ͯ]/g;

/** Formato escrito com ou sem espaço em volta do "x": "90 X 90" e "90x90". */
const FORMATO_COM_X = /(\d)\s*[x×]\s*(\d)/g;

/**
 * Reduz o texto da planta à forma comparável: sem caixa, sem acento e com os
 * formatos escritos de maneira uniforme.
 */
function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(ACENTOS_COMBINANTES, "")
    .toLowerCase()
    .replace(FORMATO_COM_X, "$1x$2")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Do nome mais específico para o mais genérico, para que um cadastro futuro cujo
 * nome contenha o de outro ("Porcelanato 90x90 Polido" x "Porcelanato 90x90")
 * case com o mais preciso. Evita depender da ordem de declaração do catálogo.
 */
const REVESTIMENTOS_POR_ESPECIFICIDADE: readonly {
  material: Material;
  nomeNormalizado: string;
}[] = REVESTIMENTOS_CADASTRADOS.map((material) => ({
  material,
  nomeNormalizado: normalizar(material.material),
})).sort((a, b) => b.nomeNormalizado.length - a.nomeNormalizado.length);

/**
 * Revestimento citado na planta mas ausente da biblioteca.
 *
 * Preserva o texto original — o orçamentista precisa ver "Vinílico" na tabela,
 * não um genérico que esconde o que a planta dizia — e assume a perda padrão,
 * declarando na fonte que o índice não é próprio.
 */
function revestimentoNaoCadastrado(textoOriginal: string): Material {
  return {
    material: textoOriginal,
    categoria: "revestimento",
    unidade: "m²",
    consumoPorUnidade: 1,
    perdaPadrao: PERDA_PADRAO_REVESTIMENTO,
    fonte: "Não cadastrado na biblioteca — perda padrão de revestimento",
    dataAtualizacao: REVESTIMENTO_NAO_ESPECIFICADO.dataAtualizacao,
  };
}

/**
 * Resolve o acabamento de um ambiente para o material que será quantificado.
 *
 * `null` cai no genérico "Piso": sem acabamento escrito na planta, escolher um
 * material concreto seria inventar. Texto que não casa nenhum cadastro vira um
 * material próprio com o nome da planta, em vez de ser silenciosamente jogado
 * na mesma pilha do resto.
 */
export function resolverMaterialDoAcabamento(
  tipoAcabamentoInformado: string | null,
): Material {
  const texto = tipoAcabamentoInformado?.trim();
  if (!texto) return REVESTIMENTO_NAO_ESPECIFICADO;

  const normalizado = normalizar(texto);
  const cadastrado = REVESTIMENTOS_POR_ESPECIFICIDADE.find((candidato) =>
    normalizado.includes(candidato.nomeNormalizado),
  );

  return cadastrado ? cadastrado.material : revestimentoNaoCadastrado(texto);
}
