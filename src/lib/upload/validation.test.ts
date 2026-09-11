import { describe, expect, it } from "vitest";

import {
  ACCEPTED_FILE_EXTENSION,
  ACCEPTED_FILE_MIME_TYPE,
  MAX_FILE_SIZE_BYTES,
  validatePdfFile,
} from "./validation";

describe("validatePdfFile", () => {
  it("valida com sucesso um arquivo PDF com extensão e MIME corretos", () => {
    const result = validatePdfFile({
      name: "planta-arquitetonica.pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: 1024 * 1024, // 1MB
    });

    expect(result).toEqual({ valid: true });
  });

  it("aceita extensão .pdf com letras maiúsculas (.PDF ou .Pdf)", () => {
    const uppercaseResult = validatePdfFile({
      name: "PROJETO.PDF",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: 500 * 1024,
    });
    expect(uppercaseResult).toEqual({ valid: true });

    const mixedResult = validatePdfFile({
      name: "Revisao-01.Pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: 500 * 1024,
    });
    expect(mixedResult).toEqual({ valid: true });
  });

  it("rejeita arquivo com extensão e MIME inválidos", () => {
    const result = validatePdfFile({
      name: "desenho.dwg",
      type: "image/vnd.dwg",
      size: 1024 * 1024,
    });

    expect(result).toEqual({
      valid: false,
      code: "invalid_type",
      message: "Envie um arquivo no formato PDF.",
    });
  });

  it("rejeita arquivo de imagem PNG ou texto", () => {
    const pngResult = validatePdfFile({
      name: "foto.png",
      type: "image/png",
      size: 2048,
    });
    expect(pngResult.valid).toBe(false);
    if (!pngResult.valid) {
      expect(pngResult.code).toBe("invalid_type");
    }

    const txtResult = validatePdfFile({
      name: "notas.txt",
      type: "text/plain",
      size: 100,
    });
    expect(txtResult.valid).toBe(false);
    if (!txtResult.valid) {
      expect(txtResult.code).toBe("invalid_type");
    }
  });

  it("aceita arquivo de tamanho exatamente igual ao limite de 10MB", () => {
    const result = validatePdfFile({
      name: "planta-limite.pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: MAX_FILE_SIZE_BYTES,
    });

    expect(result).toEqual({ valid: true });
  });

  it("rejeita arquivo que exceda o limite de 10MB por 1 byte", () => {
    const result = validatePdfFile({
      name: "planta-gigante.pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: MAX_FILE_SIZE_BYTES + 1,
    });

    expect(result).toEqual({
      valid: false,
      code: "too_large",
      message: "O arquivo excede o limite de 10MB.",
    });
  });

  it("aceita arquivo de 0 bytes desde que seja PDF", () => {
    const result = validatePdfFile({
      name: "vazio.pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: 0,
    });

    expect(result).toEqual({ valid: true });
  });

  it("exporta constantes padronizadas corretas", () => {
    expect(MAX_FILE_SIZE_BYTES).toBe(10 * 1024 * 1024);
    expect(ACCEPTED_FILE_MIME_TYPE).toBe("application/pdf");
    expect(ACCEPTED_FILE_EXTENSION).toBe(".pdf");
  });
});
