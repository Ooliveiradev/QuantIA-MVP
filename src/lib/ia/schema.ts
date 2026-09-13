import { Type, type Schema } from "@google/genai";
import { z } from "zod";
import type {
  Ambiente,
  Esquadria,
  ExtractionResult,
  NivelConfianca,
} from "@/types/extraction";

export const nivelConfiancaSchema = z.enum([
  "alta",
  "media",
  "baixa",
]) satisfies z.ZodType<NivelConfianca>;

export const ambienteSchema = z.object({
  nome: z.string().min(1),
  area_m2: z.number().positive().nullable(),
  tipo_acabamento_informado: z.string().nullable(),
  pagina_origem: z.number().int().positive().nullable().optional(),
  pavimento: z.string().nullable().optional(),
  confianca: nivelConfiancaSchema.optional(),
  justificativaConfianca: z.string().optional(),
}) satisfies z.ZodType<Ambiente>;

export const esquadriaSchema = z.object({
  codigo: z.string().min(1),
  tipo: z
    .string()
    .transform((v) =>
      v.toLowerCase().includes("janela") ? ("janela" as const) : ("porta" as const),
    ),
  largura_m: z.number().positive(),
  altura_m: z.number().positive(),
  peitoril_m: z.number().nullable().optional(),
  quantidade: z.number().int().positive().optional(),
  ambiente: z.string().nullable().optional(),
}) satisfies z.ZodType<Esquadria>;

export const extractionResultSchema = z.object({
  projeto: z.string().nullable().optional(),
  pe_direito_m: z.number().positive().nullable().optional(),
  ambientes: z.array(ambienteSchema),
  esquadrias: z.array(esquadriaSchema).optional(),
}) satisfies z.ZodType<ExtractionResult>;

/**
 * Structured Output enviado ao Gemini (`generationConfig.responseSchema`) — espelha
 * o formato de extração para que o modelo só possa responder no formato esperado.
 *
 * NOTA DE DESIGN (Etapa 3 / Issue #95):
 * O campo `confianca` NÃO é solicitado ao modelo aqui porque a auditoria empírica
 * em 10 projetos reais provou que a autoavaliação da IA é ruído (100% "alta").
 * A confiança é calculada deterministicamente pelo sistema após a extração.
 */
export const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projeto: { type: Type.STRING, nullable: true },
    pe_direito_m: { type: Type.NUMBER, nullable: true },
    ambientes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          area_m2: { type: Type.NUMBER, nullable: true },
          tipo_acabamento_informado: { type: Type.STRING, nullable: true },
          pagina_origem: { type: Type.INTEGER, nullable: true },
          pavimento: { type: Type.STRING, nullable: true },
        },
        required: [
          "nome",
          "area_m2",
          "tipo_acabamento_informado",
          "pagina_origem",
          "pavimento",
        ],
        propertyOrdering: [
          "nome",
          "area_m2",
          "tipo_acabamento_informado",
          "pagina_origem",
          "pavimento",
        ],
      },
    },
    esquadrias: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          codigo: { type: Type.STRING },
          tipo: { type: Type.STRING },
          largura_m: { type: Type.NUMBER },
          altura_m: { type: Type.NUMBER },
          peitoril_m: { type: Type.NUMBER, nullable: true },
          quantidade: { type: Type.INTEGER, nullable: true },
        },
        required: ["codigo", "tipo", "largura_m", "altura_m"],
      },
    },
  },
  required: ["ambientes"],
  propertyOrdering: ["projeto", "pe_direito_m", "ambientes", "esquadrias"],
};
