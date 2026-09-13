import { auditarCadeia } from "@/lib/auditor/auditor";
import { calcularQuantitativos } from "@/lib/calculator/calculator";
import type { Ambiente } from "@/types/extraction";
import type {
  ExtractApiErrorResponse,
  ExtractApiSuccessResponse,
} from "@/types/upload";

/** Bytes mínimos de um PDF válido — suficientes para passar na validação de tipo do input de arquivo. */
export const FAKE_PDF_BYTES = Buffer.from("%PDF-1.4\n%%EOF", "utf-8");

/**
 * Ambientes que o Gemini teria extraído da planta.
 *
 * Dois acabamentos distintos e um ambiente sem acabamento informado, para que o
 * E2E cubra o agrupamento por material (issue #72) e o fallback genérico.
 * O ambiente sem área exercita o alerta do Agente Auditor.
 */
export const AMBIENTES_EXTRAIDOS: Ambiente[] = [
  { nome: "Sala", area_m2: 24, tipo_acabamento_informado: "Porcelanato 90x90" },
  { nome: "Quarto", area_m2: 12, tipo_acabamento_informado: "Laminado" },
  { nome: "Depósito", area_m2: 6, tipo_acabamento_informado: null },
  { nome: "Banheiro", area_m2: null, tipo_acabamento_informado: null },
];

const resultadoCalculado = calcularQuantitativos(AMBIENTES_EXTRAIDOS);

/**
 * O quantitativo e as inconsistências saem do motor real, não de números
 * copiados à mão: assim o fixture não dessincroniza quando um índice da
 * biblioteca de materiais muda.
 */
export const SUCCESS_RESPONSE: ExtractApiSuccessResponse = {
  status: "ok",
  fileName: "planta-baixa.pdf",
  fileSize: FAKE_PDF_BYTES.byteLength,
  data: { ambientes: AMBIENTES_EXTRAIDOS },
  resultado: resultadoCalculado,
  inconsistencias: auditarCadeia({
    ambientes: AMBIENTES_EXTRAIDOS,
    resultado: resultadoCalculado,
  }),
};

export const BLANK_PDF_ERROR_RESPONSE: ExtractApiErrorResponse = {
  status: "error",
  message:
    "Não conseguimos identificar nenhum ambiente nesta planta. Verifique se o PDF não está em branco ou ilegível e tente novamente.",
};
