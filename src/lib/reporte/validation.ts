import { z } from "zod";
import { TIPOS_PROBLEMA } from "@/types/reporte";

export const tipoProblemaSchema = z.enum(TIPOS_PROBLEMA, {
  message: "Tipo de problema inválido.",
});

export const contextoTecnicoSchema = z
  .object({
    projetoId: z.string().nullable().optional(),
    promptVersion: z.string().nullable().optional(),
    geminiModel: z.string().nullable().optional(),
    extracaoJson: z.record(z.string(), z.unknown()).nullable().optional(),
    resultadoCalculo: z.record(z.string(), z.unknown()).nullable().optional(),
    inconsistencias: z.array(z.unknown()).nullable().optional(),
    userAgent: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
    timestamp: z.string().optional(),
  })
  .optional();

export const reporteSchema = z
  .object({
    tipoProblema: tipoProblemaSchema,
    descricao: z
      .string({ message: "A descrição é obrigatória." })
      .trim()
      .min(5, "A descrição deve ter pelo menos 5 caracteres.")
      .max(2000, "A descrição não pode exceder 2000 caracteres."),
    incluiPlanta: z.boolean().default(false),
    consentimentoPlanta: z.boolean().default(false),
    contextoTecnico: contextoTecnicoSchema,
  })
  .refine(
    (data) => {
      // Se houver envio de planta, o consentimento explícito é estritamente obrigatório (LGPD)
      if (data.incluiPlanta) {
        return data.consentimentoPlanta === true;
      }
      return true;
    },
    {
      message:
        "O consentimento explícito para compartilhamento da planta arquitetônica é obrigatório.",
      path: ["consentimentoPlanta"],
    },
  );

export type ValidatedReporteInput = z.infer<typeof reporteSchema>;

/**
 * Sanitiza o contexto técnico garantindo que chaves confidenciais
 * ou padrões de segredos não sejam acidentalmente salvos no banco.
 */
export function sanitizeContextoTecnico(
  contexto?: z.infer<typeof contextoTecnicoSchema>,
) {
  if (!contexto) return null;

  const jsonStr = JSON.stringify(contexto);
  // Redação de padrões comuns de chaves e credenciais
  const redactedStr = jsonStr.replace(
    /(AIza[0-9A-Za-z-_]{35}|sb_secret_[0-9A-Za-z-_]+|Bearer\s+[A-Za-z0-9-_.]+)/gi,
    "[REDACTED_SECRET]",
  );

  try {
    return JSON.parse(redactedStr);
  } catch {
    return null;
  }
}
