import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import type { ExtracaoEstrutural } from "@/types/multidocumento";

export const PROMPT_ESTRUTURAL = `Você é um engenheiro calculista e orçamentista especialista em leitura de projetos estruturais de concreto armado (PDF).

Analise a prancha estrutural anexada e extraia os dados técnicos consolidados no quadro resumo de formas, concreto e armaduras:

- "projeto": nome do projeto no carimbo/selo da prancha.
- "volumeConcretoTotalM3": volume total de concreto em m³ expressamente escrito no quadro resumo (ex: 28.50). Nunca estime por escala gráfica.
- "taxaAcoKgM3": consumo de aço em kg/m³ se informado no quadro de taxas (ex: 95.0). Caso contrário null.
- "massaTotalAcoKg": massa/peso total de aço CA-50/CA-60 em kg indicado no resumo geral de armaduras (ex: 2450.0). Se não houver resumo de peso, use null.
- "areaFormasM2": área de formas de madeira em m² indicada no quadro resumo.
- "classeConcretoFck": classe de resistência do concreto (ex.: "C30", "30 MPa", "C25").
- "elementos": lista de elementos estruturais descritos no quadro (vigas, lajes, pilares, sapatas), com volume em m³ e peso de aço em kg quando disponíveis.

Regras fundamentais:
- Extraia apenas valores numéricos explicitamente grafados nas tabelas e quadros da prancha.
- Nunca invente bitolas ou quantitativos inexistentes.
- Responda estritamente no formato JSON estruturado solicitado.`;

export const SCHEMA_ESTRUTURAL: Schema = {
  type: Type.OBJECT,
  properties: {
    projeto: { type: Type.STRING, nullable: true },
    volumeConcretoTotalM3: { type: Type.NUMBER, nullable: true },
    taxaAcoKgM3: { type: Type.NUMBER, nullable: true },
    massaTotalAcoKg: { type: Type.NUMBER, nullable: true },
    areaFormasM2: { type: Type.NUMBER, nullable: true },
    classeConcretoFck: { type: Type.STRING, nullable: true },
    elementos: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          elemento: { type: Type.STRING },
          volumeM3: { type: Type.NUMBER },
          armaduraKg: { type: Type.NUMBER, nullable: true },
          areaFormasM2: { type: Type.NUMBER, nullable: true },
          pagina: { type: Type.INTEGER, nullable: true },
        },
        required: ["elemento", "volumeM3"],
      },
    },
  },
  required: ["elementos"],
};

export const extracaoEstruturalSchema = z.object({
  projeto: z.string().nullable().optional(),
  volumeConcretoTotalM3: z.number().positive().nullable().optional(),
  taxaAcoKgM3: z.number().positive().nullable().optional(),
  massaTotalAcoKg: z.number().positive().nullable().optional(),
  areaFormasM2: z.number().positive().nullable().optional(),
  classeConcretoFck: z.string().nullable().optional(),
  elementos: z.array(
    z.object({
      elemento: z.string(),
      volumeM3: z.number(),
      armaduraKg: z.number().nullable().optional(),
      areaFormasM2: z.number().nullable().optional(),
      pagina: z.number().int().positive().nullable().optional(),
    }),
  ).default([]),
});

export function parsearExtracaoEstrutural(raw: unknown): ExtracaoEstrutural {
  const parsed = extracaoEstruturalSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      projeto: null,
      volumeConcretoTotalM3: null,
      taxaAcoKgM3: null,
      massaTotalAcoKg: null,
      areaFormasM2: null,
      classeConcretoFck: null,
      elementos: [],
    };
  }
  return {
    projeto: parsed.data.projeto ?? null,
    volumeConcretoTotalM3: parsed.data.volumeConcretoTotalM3 ?? null,
    taxaAcoKgM3: parsed.data.taxaAcoKgM3 ?? null,
    massaTotalAcoKg: parsed.data.massaTotalAcoKg ?? null,
    areaFormasM2: parsed.data.areaFormasM2 ?? null,
    classeConcretoFck: parsed.data.classeConcretoFck ?? null,
    elementos: parsed.data.elementos.map((e) => ({
      elemento: e.elemento,
      volumeM3: e.volumeM3,
      armaduraKg: e.armaduraKg ?? undefined,
      areaFormasM2: e.areaFormasM2 ?? undefined,
      pagina: e.pagina ?? undefined,
    })),
  };
}
