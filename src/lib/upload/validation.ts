export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_FILE_MIME_TYPE = "application/pdf";
export const ACCEPTED_FILE_EXTENSION = ".pdf";

/**
 * Assinatura canônica de arquivos PDF (magic number: '%PDF-').
 * Bytes ASCII: 0x25 (%), 0x50 (P), 0x44 (D), 0x46 (F), 0x2D (-)
 */
export const PDF_MAGIC_BYTES = [0x25, 0x50, 0x44, 0x46, 0x2d] as const;

export type FileValidationErrorCode = "invalid_type" | "too_large";

export type FileValidationResult =
  | { valid: true }
  | { valid: false; code: FileValidationErrorCode; message: string };

const VALIDATION_MESSAGES: Record<FileValidationErrorCode, string> = {
  invalid_type: "Envie um arquivo no formato PDF.",
  too_large: "O arquivo excede o limite de 10MB.",
};

export type ValidatableFile = {
  name: string;
  type: string;
  size: number;
};

/**
 * Valida a assinatura de bytes (magic number) de um cabeçalho ou arquivo PDF.
 * Garante que o arquivo de fato inicia com '%PDF-'.
 */
export function validatePdfMagicNumber(
  buffer: Uint8Array | ArrayBuffer,
): boolean {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (bytes.length < PDF_MAGIC_BYTES.length) {
    return false;
  }

  return PDF_MAGIC_BYTES.every((byte, index) => bytes[index] === byte);
}

/**
 * Valida metadados e conteúdo binário opcional de um arquivo PDF.
 * Se buffer/bytes forem passados, realiza inspeção de magic number.
 */
export function validatePdfFile(
  file: ValidatableFile,
  buffer?: Uint8Array | ArrayBuffer,
): FileValidationResult {
  const hasPdfExtension = file.name
    .toLowerCase()
    .endsWith(ACCEPTED_FILE_EXTENSION);
  const hasPdfMimeType = file.type === ACCEPTED_FILE_MIME_TYPE;

  if (!hasPdfMimeType && !hasPdfExtension) {
    return {
      valid: false,
      code: "invalid_type",
      message: VALIDATION_MESSAGES.invalid_type,
    };
  }

  if (buffer && !validatePdfMagicNumber(buffer)) {
    return {
      valid: false,
      code: "invalid_type",
      message: VALIDATION_MESSAGES.invalid_type,
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: "too_large",
      message: VALIDATION_MESSAGES.too_large,
    };
  }

  return { valid: true };
}
