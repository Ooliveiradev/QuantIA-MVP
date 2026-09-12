import { ApiError } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const generateContent = vi.fn();

vi.mock("./client", () => ({
  geminiClient: {
    models: {
      generateContent: (...args: unknown[]) => generateContent(...args),
    },
  },
  GEMINI_MODEL: "gemini-test",
}));

const { extractAmbientes, ExtractionError, calcularConfiancaAmbiente } =
  await import("./extract");

function jsonResponse(body: unknown) {
  return { text: JSON.stringify(body) };
}

const AMBIENTE_VALIDO = {
  nome: "Sala",
  area_m2: 24,
  tipo_acabamento_informado: "Porcelanato",
  pagina_origem: 1,
  pavimento: "Térreo",
};

describe("extractAmbientes", () => {
  beforeEach(() => {
    generateContent.mockReset();
    // extract.ts registra a falha original do SDK antes de convertê-la;
    // aqui o log é ruído, mas o spy permite assertar o conteúdo quando importa.
    // mockClear: o spy persiste entre os testes e as chamadas se acumulariam.
    vi.spyOn(console, "error")
      .mockImplementation(() => {})
      .mockClear();
  });

  it("retorna os ambientes extraídos enriquecidos com confiança determinística quando a resposta é válida", async () => {
    generateContent.mockResolvedValue(
      jsonResponse({
        projeto: "Casa Modelo",
        ambientes: [AMBIENTE_VALIDO],
      }),
    );

    const result = await extractAmbientes(Buffer.from("pdf"));

    expect(result).toEqual({
      projeto: "Casa Modelo",
      ambientes: [
        {
          ...AMBIENTE_VALIDO,
          confianca: "alta",
          justificativaConfianca:
            "Área e nome identificados explicitamente na prancha (Pág. 1).",
        },
      ],
    });
  });

  it("lança TIMEOUT com mensagem orientativa ao usuário quando abortada", async () => {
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
      message: expect.stringContaining("apenas a prancha da planta baixa"),
    });
  });

  it("recupera com sucesso na 2ª tentativa se a 1ª falhar com 503 transitório", async () => {
    generateContent
      .mockRejectedValueOnce(
        new ApiError({ message: "The model is overloaded", status: 503 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          projeto: "Recuperado",
          ambientes: [AMBIENTE_VALIDO],
        }),
      );

    const result = await extractAmbientes(Buffer.from("pdf"), {
      initialRetryDelayMs: 1,
    });

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(result.projeto).toBe("Recuperado");
  });

  it("recupera com sucesso na 2ª tentativa se a 1ª falhar com 429 transitório", async () => {
    generateContent
      .mockRejectedValueOnce(
        new ApiError({ message: "Too Many Requests", status: 429 }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          projeto: "Recuperado 429",
          ambientes: [AMBIENTE_VALIDO],
        }),
      );

    const result = await extractAmbientes(Buffer.from("pdf"), {
      initialRetryDelayMs: 1,
    });

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(result.projeto).toBe("Recuperado 429");
  });

  it("não faz retry em 404 (MODEL_NOT_FOUND) e falha na primeira tentativa", async () => {
    generateContent.mockRejectedValue(
      new ApiError({ message: "Model not found", status: 404 }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf"), {
        maxRetries: 3,
        initialRetryDelayMs: 1,
      }),
    ).rejects.toMatchObject({
      code: "MODEL_NOT_FOUND",
    });

    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("esgota tentativas em 429 e lança RATE_LIMITED", async () => {
    generateContent.mockRejectedValue(
      new ApiError({ message: "Too Many Requests", status: 429 }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf"), {
        maxRetries: 2,
        initialRetryDelayMs: 1,
      }),
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });

    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("esgota tentativas em 503 e lança UPSTREAM_ERROR", async () => {
    generateContent.mockRejectedValue(
      new ApiError({ message: "Service Unavailable", status: 503 }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf"), {
        maxRetries: 2,
        initialRetryDelayMs: 1,
      }),
    ).rejects.toMatchObject({
      code: "UPSTREAM_ERROR",
    });

    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("registra a mensagem original do SDK, redigindo a chave da API", async () => {
    generateContent.mockRejectedValue(
      new ApiError({
        message: "got a 400 from https://api.google.com/v1?key=SEGREDO123&x=1",
        status: 400,
      }),
    );

    await expect(
      extractAmbientes(Buffer.from("pdf"), { initialRetryDelayMs: 1 }),
    ).rejects.toThrow();

    expect(console.error).toHaveBeenCalledWith(
      "[ia/extract] falha ao consultar o Gemini",
      expect.objectContaining({ status: 400 }),
    );

    const [, detalhes] = vi.mocked(console.error).mock.calls[0] as [
      string,
      { message: string },
    ];
    expect(detalhes.message).toContain("key=[REDACTED]");
    expect(detalhes.message).not.toContain("SEGREDO123");
  });

  it("lança UPSTREAM_ERROR para falhas genéricas de rede/indisponibilidade", async () => {
    generateContent.mockRejectedValue(new Error("network down"));

    await expect(
      extractAmbientes(Buffer.from("pdf"), {
        maxRetries: 1,
        initialRetryDelayMs: 1,
      }),
    ).rejects.toMatchObject({
      code: "UPSTREAM_ERROR",
    });
  });

  it("lança EMPTY_RESPONSE quando o Gemini retorna texto vazio", async () => {
    generateContent.mockResolvedValue({ text: "" });

    await expect(extractAmbientes(Buffer.from("pdf"))).rejects.toMatchObject({
      code: "EMPTY_RESPONSE",
    });
  });

  it("lança INVALID_JSON quando a resposta não é um JSON válido", async () => {
    generateContent.mockResolvedValue({ text: "isto não é json" });

    await expect(extractAmbientes(Buffer.from("pdf"))).rejects.toMatchObject({
      code: "INVALID_JSON",
    });
  });

  it("lança SCHEMA_MISMATCH quando a resposta não corresponde ao schema esperado", async () => {
    generateContent.mockResolvedValue(jsonResponse({ foo: "bar" }));

    await expect(extractAmbientes(Buffer.from("pdf"))).rejects.toMatchObject({
      code: "SCHEMA_MISMATCH",
    });
  });

  it("lança NO_AMBIENTES_FOUND quando a planta não tem nenhum ambiente (PDF em branco/ilegível)", async () => {
    generateContent.mockResolvedValue(jsonResponse({ ambientes: [] }));

    await expect(extractAmbientes(Buffer.from("pdf"))).rejects.toMatchObject({
      code: "NO_AMBIENTES_FOUND",
    });
  });

  it("todo erro lançado é uma instância de ExtractionError", async () => {
    generateContent.mockResolvedValue({ text: "" });

    await expect(extractAmbientes(Buffer.from("pdf"))).rejects.toBeInstanceOf(
      ExtractionError,
    );
  });
});

describe("calcularConfiancaAmbiente", () => {
  it("atribui confiança 'alta' para ambientes com nome legível e área numérica explícita", () => {
    expect(
      calcularConfiancaAmbiente({
        nome: "Quarto 1",
        area_m2: 12.5,
        tipo_acabamento_informado: null,
      }),
    ).toBe("alta");
  });

  it("atribui confiança 'media' quando a área é null ou ausente", () => {
    expect(
      calcularConfiancaAmbiente({
        nome: "Lavabo",
        area_m2: null,
        tipo_acabamento_informado: null,
      }),
    ).toBe("media");
  });

  it("atribui confiança 'baixa' para ambientes com nome sem identificação ou truncado", () => {
    expect(
      calcularConfiancaAmbiente({
        nome: "Ambiente sem identificação",
        area_m2: 10,
        tipo_acabamento_informado: null,
      }),
    ).toBe("baixa");

    expect(
      calcularConfiancaAmbiente({
        nome: "Não identificado",
        area_m2: null,
        tipo_acabamento_informado: null,
      }),
    ).toBe("baixa");
  });
});
