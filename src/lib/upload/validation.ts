export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_FILE_MIME_TYPE = "application/pdf";
export const ACCEPTED_FILE_EXTENSION = ".pdf";

export type FileValidationErrorCode = "invalid_type" | "too_large";

export type FileValidationResult =
  | { valid: true }
  | { valid: false; code: FileValidationErrorCode; message: string };

const VALIDATION_MESSAGES: Record<FileValidationErrorCode, string> = {
  invalid_type: "Envie um arquivo no formato PDF.",
  too_large: "O arquivo excede o limite de 10MB.",
};

type ValidatableFile = {
  name: string;
  type: string;
  size: number;
};

export function validatePdfFile(file: ValidatableFile): FileValidationResult {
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

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      code: "too_large",
      message: VALIDATION_MESSAGES.too_large,
    };
  }

  return { valid: true };
}
