import { z } from "zod";
import type { Gabarito } from "@/types/gabarito";
import { ambienteSchema } from "@/lib/ia/schema";

/**
 * Validação do `gabarito.json` (issue #70).
 *
 * Um gabarito malformado corrompe silenciosamente a medida de acurácia: uma
 * área digitada como string, um `indices_do_profissional` esquecido, e o
 * relatório passa a comparar contra lixo sem acusar nada. Vale mais falhar na
 * leitura do arquivo do que publicar um número de acurácia inventado.
 *
 * Reusa `ambienteSchema` do Agente Extrator para garantir que gabarito e
 * extração continuem falando exatamente da mesma forma de `Ambiente`.
 */

const itemGabaritoSchema = z.object({
  material: z.string().min(1),
  unidade: z.string().min(1),
  quantidade: z.number().nonnegative(),
});

const indicesDoProfissionalSchema = z.object({
  percentual_perda: z.number().min(0).max(1),
  consumo_argamassa_kg_m2: z.number().nonnegative(),
  consumo_rejunte_kg_m2: z.number().nonnegative(),
  observacao: z.string().optional(),
});

export const gabaritoSchema = z.object({
  projeto: z.string().min(1),
  ambientes: z.array(ambienteSchema).min(1),
  resultado: z.object({
    areaTotalM2: z.number().nonnegative(),
    areaComPerdaM2: z.number().nonnegative(),
    itens: z.array(itemGabaritoSchema),
  }),
  indices_do_profissional: indicesDoProfissionalSchema,
}) satisfies z.ZodType<Gabarito>;

export class GabaritoInvalidoError extends Error {
  constructor(
    readonly caminho: string,
    readonly detalhe: string,
  ) {
    super(`Gabarito inválido em ${caminho}: ${detalhe}`);
    this.name = "GabaritoInvalidoError";
  }
}

/**
 * Interpreta o conteúdo de um `gabarito.json`, apontando o arquivo culpado
 * quando ele não bate com o formato esperado.
 */
export function lerGabarito(caminho: string, conteudo: string): Gabarito {
  let json: unknown;
  try {
    json = JSON.parse(conteudo);
  } catch (cause) {
    throw new GabaritoInvalidoError(
      caminho,
      cause instanceof Error ? cause.message : "JSON ilegível",
    );
  }

  const resultado = gabaritoSchema.safeParse(json);
  if (!resultado.success) {
    throw new GabaritoInvalidoError(
      caminho,
      resultado.error.issues
        .map((issue) => `${issue.path.join(".") || "(raiz)"}: ${issue.message}`)
        .join("; "),
    );
  }

  return resultado.data;
}
