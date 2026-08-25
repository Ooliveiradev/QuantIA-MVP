import { ApiError } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const generateContent = vi.fn();

vi.mock("./client", () => ({
  geminiClient: { models: { generateContent: (...args: unknown[]) => generateContent(...args) } },
  GEMINI_MODEL: "gemini-test",
}));

const { extractAmbientes, ExtractionError } = await import("./extract");

function jsonResponse(body: unknown) {
  return { text: JSON.stringify(body) };
}

const AMBIENTE_VALIDO = {
  nome: "Sala",
  area_m2: 24,
  tipo_acabamento_informado: "Porcelanato",
};

describe("extractAmbientes", () => {
  beforeEach(() => {
    generateContent.mockReset();
  });

  it("retorna os ambientes extraídos quando a resposta é válida", async () => {
    generateContent.mockResolvedValue(
      jsonResponse({ ambientes: [AMBIENTE_VALIDO] }),
    );

    const result = await extractAmbientes(Buffer.from("pdf"));

    expect(result).toEqual({ ambientes: [AMBIENTE_VALIDO] });
  });

  it("lança TIMEOUT quando a chamada é abortada", async () => {
    generateContent.mockImplementation(
      ({ config }: { config: { abortSignal: AbortSignal } }) =>
        new Promise((_resolve, reject) => {
          config.abortSignal.addEventListener("abort", () =>
            reject(new Error("aborted")),
          );
        }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf"), { timeoutMs: 5 }),
    ).rejects.toMatchObject({
      name: "ExtractionError",
      code: "TIMEOUT",
    });
  });

  it("lança RATE_LIMITED quando o Gemini responde 429", async () => {
    generateContent.mockRejectedValue(
      new ApiError({ message: "Too Many Requests", status: 429 }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
  });

  it("lança UPSTREAM_ERROR para falhas genéricas de rede/indisponibilidade", async () => {
    generateContent.mockRejectedValue(new Error("network down"));

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "UPSTREAM_ERROR" });
  });

  it("lança EMPTY_RESPONSE quando o Gemini retorna texto vazio", async () => {
    generateContent.mockResolvedValue({ text: "" });

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "EMPTY_RESPONSE" });
  });

  it("lança INVALID_JSON quando a resposta não é um JSON válido", async () => {
    generateContent.mockResolvedValue({ text: "isto não é json" });

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "INVALID_JSON" });
  });

  it("lança SCHEMA_MISMATCH quando a resposta não corresponde ao schema esperado", async () => {
    generateContent.mockResolvedValue(jsonResponse({ foo: "bar" }));

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "SCHEMA_MISMATCH" });
  });

  it("lança NO_AMBIENTES_FOUND quando a planta não tem nenhum ambiente (PDF em branco/ilegível)", async () => {
    generateContent.mockResolvedValue(jsonResponse({ ambientes: [] }));

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toMatchObject({ code: "NO_AMBIENTES_FOUND" });
  });

  it("todo erro lançado é uma instância de ExtractionError", async () => {
    generateContent.mockResolvedValue({ text: "" });

    await expect(
      extractAmbientes(Buffer.from("pdf")),
    ).rejects.toBeInstanceOf(ExtractionError);
  });
});
