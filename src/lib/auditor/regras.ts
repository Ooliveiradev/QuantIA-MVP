import type { Ambiente } from "@/types/extraction";
import type { ItemCalculo } from "@/types/calculo";
import type { Inconsistencia } from "@/types/auditor";
import { formatarNumeroPtBr } from "@/lib/calculator/format";

/**
 * Faixas plausíveis de área (m²) para tipologias arquitetônicas residenciais usuais (Issue #88).
 */
export const FAIXAS_PLAUVEIS_PADRAO: Record<string, { min: number; max: number }> = {
  lavabo: { min: 0.8, max: 15 },
  banheiro: { min: 1.2, max: 30 },
  sanitario: { min: 1.2, max: 30 },
  wc: { min: 1.2, max: 30 },
  quarto: { min: 3.5, max: 60 },
  dormitorio: { min: 3.5, max: 60 },
  suite: { min: 3.5, max: 60 },
  cozinha: { min: 2.0, max: 50 },
  copa: { min: 2.0, max: 50 },
  sala: { min: 4.0, max: 150 },
  estar: { min: 4.0, max: 150 },
  jantar: { min: 4.0, max: 150 },
  circulacao: { min: 0.8, max: 40 },
  corredor: { min: 0.8, max: 40 },
  hall: { min: 0.8, max: 40 },
  varanda: { min: 1.0, max: 80 },
  sacada: { min: 1.0, max: 80 },
  area_servico: { min: 1.2, max: 40 },
  lavanderia: { min: 1.2, max: 40 },
  deposito: { min: 0.8, max: 50 },
  despensa: { min: 0.8, max: 30 },
  garagem: { min: 8.0, max: 300 },
};

function normalizarTexto(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Regra 1: Detecta ambientes identificados na planta sem área extraída (null).
 */
export function verificarAreaAusente(
  ambientes: readonly Ambiente[],
): Inconsistencia[] {
  return ambientes
    .filter((a) => a.area_m2 === null || a.area_m2 === undefined)
    .map((a) => {
      const refPagina = a.pagina_origem ? ` (página ${a.pagina_origem})` : "";
      return {
        tipo: "AREA_AUSENTE" as const,
        ambiente: a.nome,
        mensagem: `"${a.nome}" foi identificado na planta${refPagina}, mas não tem área extraída. Verifique a planta original.`,
        severidade: "alta" as const,
        pagina: a.pagina_origem ?? undefined,
        acaoSugerida: "Verifique a planta original.",
      };
    });
}

/**
 * Regra 2: Detecta ambiente sem acabamento informado quando outros ambientes possuem acabamento.
 */
export function verificarAcabamentoAusente(
  ambientes: readonly Ambiente[],
): Inconsistencia[] {
  const algumPossuiAcabamento = ambientes.some(
    (a) =>
      typeof a.tipo_acabamento_informado === "string" &&
      a.tipo_acabamento_informado.trim().length > 0,
  );

  if (!algumPossuiAcabamento) {
    return [];
  }

  const inconsistencias: Inconsistencia[] = [];

  for (const a of ambientes) {
    if (a.area_m2 !== null && (!a.tipo_acabamento_informado || !a.tipo_acabamento_informado.trim())) {
      const refPagina = a.pagina_origem ? ` (página ${a.pagina_origem})` : "";
      inconsistencias.push({
        tipo: "ACABAMENTO_AUSENTE",
        ambiente: a.nome,
        mensagem: `"${a.nome}" não possui acabamento de piso especificado.${refPagina} Especifique o acabamento ou consulte a legenda de acabamentos na prancha.`,
        severidade: "baixa",
        pagina: a.pagina_origem ?? undefined,
        acaoSugerida: "Especifique o acabamento ou consulte a legenda de acabamentos na prancha.",
      });
    }
  }

  return inconsistencias;
}

/**
 * Regra 3: Detecta áreas atípicas fora de faixas plausíveis arquitetônicas.
 */
export function verificarAreaForaDeFaixa(
  ambientes: readonly Ambiente[],
  limitesFaixas: Record<string, { min: number; max: number }> = FAIXAS_PLAUVEIS_PADRAO,
): Inconsistencia[] {
  const padroesFaixas = Object.entries(limitesFaixas).map(([chave, limites]) => ({
    padrao: new RegExp(normalizarTexto(chave)),
    limites,
  }));

  const inconsistencias: Inconsistencia[] = [];

  for (const a of ambientes) {
    if (typeof a.area_m2 !== "number" || a.area_m2 <= 0) continue;

    const nomeNorm = normalizarTexto(a.nome);
    const faixaEncontrada = padroesFaixas.find((p) => p.padrao.test(nomeNorm))?.limites;

    if (faixaEncontrada) {
      if (a.area_m2 < faixaEncontrada.min || a.area_m2 > faixaEncontrada.max) {
        const refPagina = a.pagina_origem ? ` (página ${a.pagina_origem})` : "";
        inconsistencias.push({
          tipo: "AREA_FORA_DE_FAIXA",
          ambiente: a.nome,
          mensagem: `Área de ${formatarNumeroPtBr(a.area_m2)}m² para "${a.nome}" parece atípica (faixa esperada: ${formatarNumeroPtBr(faixaEncontrada.min)}m² a ${formatarNumeroPtBr(faixaEncontrada.max)}m²).${refPagina} Verifique a cota ou texto na prancha.`,
          severidade: "media",
          pagina: a.pagina_origem ?? undefined,
          acaoSugerida: "Verifique a cota ou texto na prancha para confirmar a dimensão real.",
        });
      }
    }
  }

  return inconsistencias;
}

/**
 * Regra 4: Detecta ambientes duplicados com mesmo nome e mesma área na mesma prancha/projeto.
 */
export function verificarAmbientesDuplicados(
  ambientes: readonly Ambiente[],
): Inconsistencia[] {
  const contagens = new Map<string, Ambiente[]>();

  for (const a of ambientes) {
    if (a.area_m2 === null || a.area_m2 === undefined) continue;
    const chave = `${normalizarTexto(a.nome)}_${a.area_m2}_${a.pagina_origem ?? 1}`;
    const grupo = contagens.get(chave) ?? [];
    grupo.push(a);
    contagens.set(chave, grupo);
  }

  const inconsistencias: Inconsistencia[] = [];

  for (const grupo of contagens.values()) {
    if (grupo.length > 1) {
      const primeiro = grupo[0];
      const refPagina = primeiro.pagina_origem ? ` (página ${primeiro.pagina_origem})` : "";
      inconsistencias.push({
        tipo: "AMBIENTE_DUPLICADO",
        ambiente: primeiro.nome,
        mensagem: `Ambiente "${primeiro.nome}" com área idêntica de ${formatarNumeroPtBr(primeiro.area_m2!)}m² foi detectado ${grupo.length} vezes.${refPagina} Verifique se não houve leitura duplicada na prancha.`,
        severidade: "alta",
        pagina: primeiro.pagina_origem ?? undefined,
        acaoSugerida: "Verifique a prancha para confirmar se são cômodos distintos ou leitura duplicada.",
      });
    }
  }

  return inconsistencias;
}

/**
 * Regra 5: Detecta itens calculados com nível de confiança baixa.
 */
export function verificarConfiancaBaixa(
  itens: readonly ItemCalculo[] = [],
): Inconsistencia[] {
  const inconsistencias: Inconsistencia[] = [];

  for (const item of itens) {
    if (item.confianca === "baixa" && item.quantidade > 0) {
      inconsistencias.push({
        tipo: "CONFIANCA_BAIXA",
        ambiente: item.material,
        mensagem: `Item "${item.material}" calculado com nível de confiança baixo devido a dados inferidos ou parciais. Recomenda-se conferência manual.`,
        severidade: "baixa",
        acaoSugerida: "Revise a memória de cálculo do item e confira as medidas na prancha.",
      });
    }
  }

  return inconsistencias;
}

/**
 * Regra 6: Detecta divergências dimensionais entre projetos de diferentes disciplinas (Issue #87).
 * Ex: Arquitetura indica que a Sala tem 20m² mas a prancha Elétrica indica 25m².
 */
export function verificarDivergenciaDisciplinas(
  divergencias: readonly import("@/types/multidocumento").DivergenciaAmbienteDisciplina[] = [],
): Inconsistencia[] {
  return divergencias.map((d) => {
    const nomeDisc =
      d.disciplina === "eletrico"
        ? "Elétrica"
        : d.disciplina === "hidrossanitario"
          ? "Hidrossanitária"
          : "Estrutural";

    return {
      tipo: "DIVERGENCIA_DISCIPLINAS",
      ambiente: d.ambiente,
      mensagem: `Divergência inter-disciplinar no ambiente "${d.ambiente}": Arquitetura indica ${formatarNumeroPtBr(d.areaArquiteturaM2)}m² enquanto o projeto de ${nomeDisc} indica ${formatarNumeroPtBr(d.areaDisciplinaM2)}m² (variação de ${d.percentualDivergencia}%).`,
      severidade: "media",
      acaoSugerida: `Consulte os projetistas de Arquitetura e ${nomeDisc} para compatibilizar a área de "${d.ambiente}".`,
    };
  });
}
