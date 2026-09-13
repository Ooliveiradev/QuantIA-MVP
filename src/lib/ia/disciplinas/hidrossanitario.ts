import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import type { ExtracaoHidrossanitario } from "@/types/multidocumento";

export const PROMPT_HIDROSSANITARIO = `Você é um engenheiro hidrossanitário e orçamentista especialista em leitura de projetos de instalações prediais de água fria e esgoto sanitário (PDF).

Analise a prancha hidrossanitária anexada e extraia os quantitativos do resumo de materiais e esquemas isométricos:

- "projeto": nome do projeto no carimbo/selo.
- "comprimentoTubulacaoAguaFriaM": metragem total linear de tubos PVC soldável de água fria (DN 20mm, 25mm, 32mm, 50mm) em metros.
- "comprimentoTubulacaoEsgotoM": metragem total linear de tubos PVC para esgoto e ventilação (DN 40mm, 50mm, 75mm, 100mm) em metros.
- "totalPontosConsumo": número de pontos de utilização (pontos de água fria para chuveiro, lavatório, pia, bacia sanitária, máquina de lavar).
- "totalPecasConexoes": quantidade total de conexões hidráulicas (joelhos 90°, curvas, tês, luvas) se informada no quadro.
- "tubulacoesPorAmbiente": lista de ambientes atendidos (ex.: "Banheiro Social", "Cozinha", "Área de Serviço"), indicando tipo da tubulação, metragem e área declarada em m² se estiver grafada na planta.

Regras fundamentais:
- Extraia apenas dados textuais ou tabelados na prancha.
- Responda exclusivamente no formato JSON solicitado.`;

export const SCHEMA_HIDROSSANITARIO: Schema = {
  type: Type.OBJECT,
  properties: {
    projeto: { type: Type.STRING, nullable: true },
    comprimentoTubulacaoAguaFriaM: { type: Type.NUMBER },
    comprimentoTubulacaoEsgotoM: { type: Type.NUMBER },
    totalPontosConsumo: { type: Type.INTEGER },
    totalPecasConexoes: { type: Type.INTEGER },
    tubulacoesPorAmbiente: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          ambiente: { type: Type.STRING },
          tipo: { type: Type.STRING },
          comprimentoM: { type: Type.NUMBER },
          areaDeclaradaM2: { type: Type.NUMBER, nullable: true },
          pagina: { type: Type.INTEGER, nullable: true },
        },
        required: ["ambiente", "tipo", "comprimentoM"],
      },
    },
  },
  required: [
    "comprimentoTubulacaoAguaFriaM",
    "comprimentoTubulacaoEsgotoM",
    "totalPontosConsumo",
    "totalPecasConexoes",
    "tubulacoesPorAmbiente",
  ],
};

export const extracaoHidrossanitarioSchema = z.object({
  projeto: z.string().nullable().optional(),
  comprimentoTubulacaoAguaFriaM: z.number().nonnegative().default(0),
  comprimentoTubulacaoEsgotoM: z.number().nonnegative().default(0),
  totalPontosConsumo: z.number().int().nonnegative().default(0),
  totalPecasConexoes: z.number().int().nonnegative().default(0),
  tubulacoesPorAmbiente: z.array(
    z.object({
      ambiente: z.string(),
      tipo: z.string().transform((v) =>
        v.toLowerCase().includes("esgoto") ? ("esgoto" as const) : ("agua_fria" as const),
      ),
      comprimentoM: z.number().nonnegative(),
      areaDeclaradaM2: z.number().positive().nullable().optional(),
      pagina: z.number().int().positive().nullable().optional(),
    }),
  ).default([]),
});

export function parsearExtracaoHidrossanitario(raw: unknown): ExtracaoHidrossanitario {
  const parsed = extracaoHidrossanitarioSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      projeto: null,
      comprimentoTubulacaoAguaFriaM: 0,
      comprimentoTubulacaoEsgotoM: 0,
      totalPontosConsumo: 0,
      totalPecasConexoes: 0,
      tubulacoesPorAmbiente: [],
    };
  }
  return {
    projeto: parsed.data.projeto ?? null,
    comprimentoTubulacaoAguaFriaM: parsed.data.comprimentoTubulacaoAguaFriaM,
    comprimentoTubulacaoEsgotoM: parsed.data.comprimentoTubulacaoEsgotoM,
    totalPontosConsumo: parsed.data.totalPontosConsumo,
    totalPecasConexoes: parsed.data.totalPecasConexoes,
    tubulacoesPorAmbiente: parsed.data.tubulacoesPorAmbiente.map((t) => ({
      ambiente: t.ambiente,
      tipo: t.tipo,
      comprimentoM: t.comprimentoM,
      areaDeclaradaM2: t.areaDeclaradaM2 ?? undefined,
      pagina: t.pagina ?? undefined,
    })),
  };
}
