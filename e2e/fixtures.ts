import type {
  ExtractApiErrorResponse,
  ExtractApiSuccessResponse,
} from "@/types/upload";

/** Bytes mínimos de um PDF válido — suficientes para passar na validação de tipo do input de arquivo. */
export const FAKE_PDF_BYTES = Buffer.from(
  "%PDF-1.4\n%%EOF",
  "utf-8",
);

export const SUCCESS_RESPONSE: ExtractApiSuccessResponse = {
  status: "ok",
  fileName: "planta-baixa.pdf",
  fileSize: FAKE_PDF_BYTES.byteLength,
  data: {
    ambientes: [
      { nome: "Sala", area_m2: 24, tipo_acabamento_informado: "Porcelanato" },
      { nome: "Quarto", area_m2: 12, tipo_acabamento_informado: null },
    ],
  },
  resultado: {
    areaTotalM2: 36,
    areaComPerdaM2: 38.88,
    itens: [
      {
        material: "Piso",
        unidade: "m²",
        quantidade: 38.88,
        memoria: "Soma das áreas (Sala 24m² + Quarto 12m²) = 36m². + 8% de perda = 38,88m² de Piso.",
      },
      {
        material: "Argamassa Colante ACIII",
        unidade: "kg",
        quantidade: 194.4,
        memoria: "Área com perda (38,88m²) × 5kg/m² = 194,4kg de Argamassa Colante ACIII.",
      },
      {
        material: "Rejunte",
        unidade: "kg",
        quantidade: 19.44,
        memoria: "Área com perda (38,88m²) × 0,5kg/m² = 19,44kg de Rejunte.",
      },
    ],
  },
  inconsistencias: [],
};

export const BLANK_PDF_ERROR_RESPONSE: ExtractApiErrorResponse = {
  status: "error",
  message:
    "Não conseguimos identificar nenhum ambiente nesta planta. Verifique se o PDF não está em branco ou ilegível e tente novamente.",
};
