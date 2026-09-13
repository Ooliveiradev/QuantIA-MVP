import type { Material } from "@/types/material";
import {
  PERDA_PADRAO_REVESTIMENTO,
  REVESTIMENTOS_CADASTRADOS,
  REVESTIMENTO_NAO_ESPECIFICADO,
} from "@/lib/calculator/composicoes";
import { normalizarTexto } from "@/lib/texto";

/**
 * Traduz o `tipo_acabamento_informado` extraído da planta — texto livre, escrito
 * por um projetista, não por um sistema — no material correspondente da
 * biblioteca (issue #72).
 *
 * Até aqui esse campo era extraído e descartado: `calcularQuantitativos()` lia
 * apenas `nome` e `area_m2`, e por isso a tabela mostrava "Piso" genérico em vez
 * de "Porcelanato 90x90".
 */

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
  nomeNormalizado: normalizarTexto(material.material),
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

  const normalizado = normalizarTexto(texto);
  const cadastrado = REVESTIMENTOS_POR_ESPECIFICIDADE.find((candidato) =>
    normalizado.includes(candidato.nomeNormalizado),
  );

  return cadastrado ? cadastrado.material : revestimentoNaoCadastrado(texto);
}

/**
 * Identifica se um ambiente é classificado como Área Molhada ou Molhável (NBR 15575 / SINAPI),
 * tais como banheiros, cozinhas, lavabos e áreas de serviço.
 * Áreas molhadas demandam impermeabilização e revestimento cerâmico vertical.
 */
export function isAreaMolhada(nomeAmbiente?: string | null): boolean {
  if (!nomeAmbiente) return false;
  const norm = normalizarTexto(nomeAmbiente);
  return (
    norm.includes("banheiro") ||
    norm.includes("banho") ||
    norm.includes("lavabo") ||
    norm.includes("sanit") ||
    norm.includes("wc") ||
    norm.includes("bwc") ||
    norm.includes("ducha") ||
    norm.includes("chuveiro") ||
    norm.includes("cozinha") ||
    norm.includes("servico") ||
    norm.includes("lavanderia") ||
    norm.includes("copa") ||
    norm.includes("vestiario") ||
    norm.includes("fraldario") ||
    norm.includes("varanda") ||
    norm.includes("sacada") ||
    norm.includes("terraco")
  );
}

/**
 * Identifica se um ambiente é considerado externo ou aberto ao ar livre
 * (ex: varandas, sacadas, terraços, garagens, jardins, quintais, fachadas).
 */
export function isAmbienteExterno(nomeAmbiente?: string | null): boolean {
  if (!nomeAmbiente) return false;
  const norm = normalizarTexto(nomeAmbiente);
  return (
    norm.includes("varanda") ||
    norm.includes("sacada") ||
    norm.includes("terraco") ||
    norm.includes("alpendre") ||
    norm.includes("garagem") ||
    norm.includes("abrigo") ||
    norm.includes("jardim") ||
    norm.includes("quintal") ||
    norm.includes("extern") ||
    norm.includes("deck") ||
    norm.includes("fachada")
  );
}

/**
 * Identifica se um ambiente é classificado como Área Molhada Interna (NBR 15575 / SINAPI 87265),
 * onde é aplicado revestimento cerâmico vertical até o teto por padrão:
 * banheiros, lavabos, sanitários, cozinhas, áreas de serviço, lavanderias e copas.
 * Exclui varandas, sacadas e áreas externas onde azulejos até o teto não se aplicam por padrão.
 */
export function isAreaMolhadaInterna(nomeAmbiente?: string | null): boolean {
  if (!nomeAmbiente) return false;
  if (isAmbienteExterno(nomeAmbiente)) return false;
  const norm = normalizarTexto(nomeAmbiente);
  return (
    norm.includes("banheiro") ||
    norm.includes("banho") ||
    norm.includes("lavabo") ||
    norm.includes("sanit") ||
    norm.includes("wc") ||
    norm.includes("bwc") ||
    norm.includes("ducha") ||
    norm.includes("chuveiro") ||
    norm.includes("cozinha") ||
    norm.includes("servico") ||
    norm.includes("lavanderia") ||
    norm.includes("copa") ||
    norm.includes("vestiario") ||
    norm.includes("fraldario")
  );
}

