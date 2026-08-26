/**
 * Normalização de texto vindo da planta.
 *
 * Nomes de ambiente e tipos de acabamento são escritos por um projetista, não
 * por um sistema: "Banheiro Social", "BANHEIRO SOCIAL" e "Banheiro  social" são
 * o mesmo cômodo. Comparar as formas cruas produziria divergência onde não há.
 *
 * Usado tanto pelo motor de cálculo (`lib/calculator/acabamento`) quanto pelo
 * comparador do dataset (`lib/validation`), que precisam casar os textos
 * exatamente pelo mesmo critério — senão o relatório de acurácia mede a
 * diferença entre duas normalizações, e não a leitura do modelo.
 */

/** Marcas de acentuação separadas pela decomposição NFD (U+0300–U+036F). */
const ACENTOS_COMBINANTES = /[̀-ͯ]/g;

/** Formato escrito com ou sem espaço em volta do "x": "90 X 90" e "90x90". */
const FORMATO_COM_X = /(\d)\s*[x×]\s*(\d)/g;

export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(ACENTOS_COMBINANTES, "")
    .toLowerCase()
    .replace(FORMATO_COM_X, "$1x$2")
    .replace(/\s+/g, " ")
    .trim();
}
