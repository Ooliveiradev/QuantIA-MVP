import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import type { ExtracaoEletrico } from "@/types/multidocumento";

export const PROMPT_ELETRICO = `Você é um engenheiro eletricista e orçamentista especialista em leitura de projetos elétricos prediais (PDF).

Analise a prancha elétrica anexada e extraia os quantitativos do Quadro de Cargas e Lista de Materiais:

- "projeto": nome do projeto no carimbo/selo.
- "totalPontosTomadaIluminacao": contagem total de pontos elétricos (pontos de luz, arandela, tomadas 2P+T 10A/20A, interruptores).
- "comprimentoEletrodutosM": metragem total de eletrodutos em metros lineares indicada na lista de materiais.
- "comprimentoCabosFiosM": metragem total de condutores de cobre (cabos flexíveis 1,5mm², 2,5mm², 4,0mm²) em metros.
- "totalQuadrosDistribuicao": quantidade de quadros de distribuição de circuitos (QDC).
- "pontosPorAmbiente": lista de cômodos/ambientes indicados na planta com a contagem de pontos e, se houver, a área do ambiente grafada no desenho (em m²).

Regras fundamentais:
- Extraia apenas dados textuais ou tabelados na prancha.
- Responda exclusivamente no formato JSON especificado.`;

export const SCHEMA_ELETRICO: Schema = {
  type: Type.OBJECT,
  properties: {
    projeto: { type: Type.STRING, nullable: true },
    totalPontosTomadaIluminacao: { type: Type.INTEGER },
    comprimentoEletrodutosM: { type: Type.NUMBER },
    comprimentoCabosFiosM: { type: Type.NUMBER },
    totalQuadrosDistribuicao: { type: Type.INTEGER },
    pontosPorAmbiente: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ambiente: { type: Type.STRING },
          pontos: { type: Type.INTEGER },
          areaDeclaradaM2: { type: Type.NUMBER, nullable: true },
          pagina: { type: Type.INTEGER, nullable: true },
        },
        required: ["ambiente", "pontos"],
      },
    },
  },
  required: [
    "totalPontosTomadaIluminacao",
    "comprimentoEletrodutosM",
    "comprimentoCabosFiosM",
    "totalQuadrosDistribuicao",
    "pontosPorAmbiente",
  ],
};

export const extracaoEletricoSchema = z.object({
  projeto: z.string().nullable().optional(),
  totalPontosTomadaIluminacao: z.number().int().nonnegative().default(0),
  comprimentoEletrodutosM: z.number().nonnegative().default(0),
  comprimentoCabosFiosM: z.number().nonnegative().default(0),
  totalQuadrosDistribuicao: z.number().int().nonnegative().default(1),
  pontosPorAmbiente: z.array(
    z.object({
      ambiente: z.string(),
      pontos: z.number().int().nonnegative(),
      areaDeclaradaM2: z.number().positive().nullable().optional(),
      pagina: z.number().int().positive().nullable().optional(),
    }),
  ).default([]),
});

export function parsearExtracaoEletrico(raw: unknown): ExtracaoEletrico {
  const parsed = extracaoEletricoSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      projeto: null,
      totalPontosTomadaIluminacao: 0,
      comprimentoEletrodutosM: 0,
      comprimentoCabosFiosM: 0,
      totalQuadrosDistribuicao: 1,
      pontosPorAmbiente: [],
    };
  }
  return {
    projeto: parsed.data.projeto ?? null,
    totalPontosTomadaIluminacao: parsed.data.totalPontosTomadaIluminacao,
    comprimentoEletrodutosM: parsed.data.comprimentoEletrodutosM,
    comprimentoCabosFiosM: parsed.data.comprimentoCabosFiosM,
    totalQuadrosDistribuicao: parsed.data.totalQuadrosDistribuicao,
    pontosPorAmbiente: parsed.data.pontosPorAmbiente.map((p) => ({
      ambiente: p.ambiente,
      pontos: p.pontos,
      areaDeclaradaM2: p.areaDeclaradaM2 ?? undefined,
      pagina: p.pagina ?? undefined,
    })),
  };
}
