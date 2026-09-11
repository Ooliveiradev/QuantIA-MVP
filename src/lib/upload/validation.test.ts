import { describe, expect, it } from "vitest";

import {
  ACCEPTED_FILE_EXTENSION,
  ACCEPTED_FILE_MIME_TYPE,
  MAX_FILE_SIZE_BYTES,
  PDF_MAGIC_BYTES,
  validatePdfFile,
  validatePdfMagicNumber,
} from "./validation";

describe("validatePdfMagicNumber", () => {
  it("retorna true para cabeçalho canônico %PDF- em Buffer do Node", () => {
    const buffer = Buffer.from("%PDF-1.4 header content");
    expect(validatePdfMagicNumber(buffer)).toBe(true);
  });

  it("retorna true para cabeçalho canônico %PDF- em Uint8Array", () => {
    const uint8 = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37,
    ]);
    expect(validatePdfMagicNumber(uint8)).toBe(true);
  });

  it("retorna true para cabeçalho canônico %PDF- em ArrayBuffer", () => {
    const uint8 = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]);
    expect(validatePdfMagicNumber(uint8.buffer)).toBe(true);
  });

  it("retorna false para buffers menores que 5 bytes", () => {
    expect(validatePdfMagicNumber(Buffer.from("%PDF"))).toBe(false);
    expect(validatePdfMagicNumber(new Uint8Array([]))).toBe(false);
    expect(validatePdfMagicNumber(new Uint8Array([0x25]))).toBe(false);
  });

  it("retorna false para arquivos de outros formatos mesmo com 5+ bytes", () => {
    // PNG magic number: \x89PNG\r\n\x1a\n
    const pngBuffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(validatePdfMagicNumber(pngBuffer)).toBe(false);

    // ZIP / PK magic number: PK\x03\x04
    const zipBuffer = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14]);
    expect(validatePdfMagicNumber(zipBuffer)).toBe(false);

    // Texto plano simples
    const textBuffer = Buffer.from("Hello world, not a PDF!");
    expect(validatePdfMagicNumber(textBuffer)).toBe(false);
  });
});

describe("validatePdfFile", () => {
  it("valida com sucesso um arquivo PDF com extensão e MIME corretos", () => {
    const result = validatePdfFile({
      name: "planta-arquitetonica.pdf",
      type: ACCEPTED_FILE_MIME_TYPE,
      size: 1024 * 1024, // 1MB
    });

    expect(result).toEqual({ valid: true });
  });

  it("valida com sucesso quando fornecido buffer com magic number %PDF- válido", () => {
    const validBuffer = Buffer.from("%PDF-1.7 arquitetura projeto");
    const result = validatePdfFile(
      {
        name: "planta-arquitetonica.pdf",
        type: ACCEPTED_FILE_MIME_TYPE,
        size: 1024 * 1024,
      },
      validBuffer,
    );

    expect(result).toEqual({ valid: true });
  });

  it("rejeita arquivo com extensão e MIME válidos mas buffer sem assinatura %PDF-", () => {
    const fakePdfBuffer = Buffer.from("MZ executavel disfarçado de pdf");
    const result = validatePdfFile(
      {
        name: "projeto-malicioso.pdf",
        type: ACCEPTED_FILE_MIME_TYPE,
        size: 2048,
      },
      fakePdfBuffer,
    );

    expect(result).toEqual({
      valid: false,
      code: "invalid_type",
      message: "Envie um arquivo no formato PDF.",
    });
  });

  it("rejeita arquivo com buffer vazio de 0 bytes quando fornecido", () => {
    const emptyBuffer = Buffer.from([]);
    const result = validatePdfFile(
      {
        name: "vazio.pdf",
        type: ACCEPTED_FILE_MIME_TYPE,
        size: 0,
      },
      emptyBuffer,
    );

    expect(result).toEqual({
      valid: false,
      code: "invalid_type",
      message: "Envie um arquivo no formato PDF.",
    });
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

  it("aceita arquivo de 0 bytes na validação de metadados quando buffer não for fornecido", () => {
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
    expect(PDF_MAGIC_BYTES).toEqual([0x25, 0x50, 0x44, 0x46, 0x2d]);
  });
});
