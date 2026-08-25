import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import type { Ambiente, ExtractionResult } from "@/types/extraction";

export const ambienteSchema = z.object({
  nome: z.string().min(1),
  area_m2: z.number().positive().nullable(),
  tipo_acabamento_informado: z.string().nullable(),
}) satisfies z.ZodType<Ambiente>;

export const extractionResultSchema = z.object({
  ambientes: z.array(ambienteSchema),
}) satisfies z.ZodType<ExtractionResult>;

/**
 * Structured Output enviado ao Gemini (`generationConfig.responseSchema`) — espelha
 * `extractionResultSchema` para que o modelo só possa responder no formato esperado.
 */
export const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    ambientes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          area_m2: { type: Type.NUMBER, nullable: true },
          tipo_acabamento_informado: { type: Type.STRING, nullable: true },
        },
        required: ["nome", "area_m2", "tipo_acabamento_informado"],
        propertyOrdering: ["nome", "area_m2", "tipo_acabamento_informado"],
      },
    },
  },
  required: ["ambientes"],
};
