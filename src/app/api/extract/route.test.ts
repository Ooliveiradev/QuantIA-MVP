import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock de server-only para testes fora do Next.js runtime
vi.mock("server-only", () => ({}));
process.env.GEMINI_API_KEY = "dummy-test-key";

import { ExtractionError, type ExtractionErrorCode } from "@/lib/ia/extract";
import type {
  ExtractApiErrorResponse,
  ExtractApiSuccessResponse,
} from "@/types/upload";

// Mock do extractAmbientes para isolar a chamada externa ao Gemini
vi.mock("@/lib/ia/extract", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/ia/extract")>();
  return {
    ...actual,
    extractAmbientes: vi.fn(),
  };
});

vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  getBetaAccess: vi
    .fn()
    .mockResolvedValue({ authorized: true, userId: "beta-user" }),
}));
vi.mock("@/lib/auth/guards", () => ({ guardIdentityRate: vi.fn(() => null) }));
import { getBetaAccess } from "@/lib/auth/session";
import { POST } from "./route";
import { extractAmbientes } from "@/lib/ia/extract";

const mockedExtractAmbientes = vi.mocked(extractAmbientes);

function createPdfRequest(
  options: {
    fileName?: string;
    mimeType?: string;
    content?: string;
    ip?: string;
    omitFile?: boolean;
    emptyBody?: boolean;
    scope?: string[];
    estimativaEstrutura?: boolean;
    lajeConfirmada?: boolean;
    areaLaje?: string;
  } = {},
): Request {
  const ip =
    options.ip ?? `192.168.100.${Math.floor(Math.random() * 200) + 10}`;

  if (options.emptyBody) {
    return new Request("http://localhost:3000/api/extract", {
      method: "POST",
      headers: {
        "x-forwarded-for": ip,
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });
  }

  const formData = new FormData();
  if (options.scope) formData.append("scope", JSON.stringify(options.scope));
  if (options.estimativaEstrutura)
    formData.append("estimativaEstruturaConfirmada", "true");
  if (options.lajeConfirmada)
    formData.append("lajeTrelicadaConfirmada", "true");
  if (options.areaLaje !== undefined)
    formData.append("areaLajeTrelicadaM2", options.areaLaje);
  if (!options.omitFile) {
    const fileName = options.fileName ?? "projeto-teste.pdf";
    const mimeType = options.mimeType ?? "application/pdf";
    const content = options.content ?? "%PDF-1.4 mock content";
    const file = new File([content], fileName, { type: mimeType });
    formData.append("file", file);
  }

  return new Request("http://localhost:3000/api/extract", {
    method: "POST",
    headers: {
      "x-forwarded-for": ip,
    },
    body: formData,
  });
}

describe("Route Handler: POST /api/extract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Validação de requisição e entrada", () => {
    it("rejeita confirmação de laje sem área positiva antes de chamar a IA", async () => {
      const response = await POST(
        createPdfRequest({
          scope: ["estrutura"],
          lajeConfirmada: true,
          areaLaje: "0",
        }),
      );
      expect(response.status).toBe(400);
      expect(mockedExtractAmbientes).not.toHaveBeenCalled();
    });

    it("não ativa estrutura paramétrica só por incluir a disciplina no escopo", async () => {
      mockedExtractAmbientes.mockResolvedValueOnce({
        projeto: "Casa",
        ambientes: [
          { nome: "Sala", area_m2: 20, tipo_acabamento_informado: null },
        ],
      });
      const response = await POST(createPdfRequest({ scope: ["estrutura"] }));
      const json = (await response.json()) as ExtractApiSuccessResponse;
      expect(response.status).toBe(200);
      expect(json.resultado.itens).toEqual([]);
    });

    it("ativa laje independente de vigas e pilares após confirmação e área", async () => {
      mockedExtractAmbientes.mockResolvedValueOnce({
        projeto: "Casa",
        ambientes: [
          { nome: "Sala", area_m2: 20, tipo_acabamento_informado: null },
        ],
      });
      const response = await POST(
        createPdfRequest({
          scope: ["estrutura"],
          lajeConfirmada: true,
          areaLaje: "12",
        }),
      );
      const json = (await response.json()) as ExtractApiSuccessResponse;
      expect(response.status).toBe(200);
      expect(json.resultado.itens).toHaveLength(3);
      expect(json.resultado.itens[0].quantidadeProjeto).toBe(12);
    });

    it("rejeita requisição quando o corpo não pode ser lido como FormData", async () => {
      const request = createPdfRequest({ emptyBody: true });
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiErrorResponse;

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toMatch(/não foi possível processar/i);
    });

    it("rejeita requisição sem o campo 'file' no FormData", async () => {
      const request = createPdfRequest({ omitFile: true });
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiErrorResponse;

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toBe("Nenhum arquivo foi enviado.");
    });

    it("rejeita arquivo com extensão inválida (.dwg)", async () => {
      const request = createPdfRequest({
        fileName: "planta.dwg",
        mimeType: "application/acad",
      });
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiErrorResponse;

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toBe("Envie um arquivo no formato PDF.");
    });

    it("rejeita arquivo com extensão e MIME .pdf mas com conteúdo arbitrário sem magic number %PDF-", async () => {
      const request = createPdfRequest({
        fileName: "malicioso.pdf",
        mimeType: "application/pdf",
        content: "echo 'arquivo malicioso sem assinatura de pdf'",
      });
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiErrorResponse;

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toBe("Envie um arquivo no formato PDF.");
      expect(mockedExtractAmbientes).not.toHaveBeenCalled();
    });

    it("rejeita requisição quando o rate limit por IP é excedido", async () => {
      const ip = "10.0.0.99";

      // 10 requisições permitidas
      for (let i = 0; i < 10; i++) {
        mockedExtractAmbientes.mockResolvedValueOnce({
          projeto: "Projeto Rate",
          ambientes: [
            { nome: "Sala", area_m2: 20, tipo_acabamento_informado: null },
          ],
        });
        const req = createPdfRequest({ ip });
        const res = await POST(req);
        expect(res.status).toBe(200);
      }

      // A 11ª requisição deve ser bloqueada com 429
      const blockedReq = createPdfRequest({ ip });
      const blockedRes = await POST(blockedReq);
      const blockedJson = (await blockedRes.json()) as ExtractApiErrorResponse;

      expect(blockedRes.status).toBe(429);
      expect(blockedJson.status).toBe("error");
      expect(blockedJson.message).toMatch(/Muitas análises/i);
      expect(blockedRes.headers.get("retry-after")).toBeDefined();
    });
  });

  describe("Processamento bem-sucedido", () => {
    it("extrai ambientes, calcula quantitativos e audita inconsistências com sucesso (200)", async () => {
      mockedExtractAmbientes.mockResolvedValueOnce({
        projeto: "Residencial Modelo",
        ambientes: [
          {
            nome: "Sala de Estar",
            area_m2: 25.5,
            tipo_acabamento_informado: "Porcelanato 90x90",
            pagina_origem: 1,
            pavimento: "Térreo",
            confianca: "alta",
          },
          {
            nome: "Quarto 1",
            area_m2: 12.0,
            tipo_acabamento_informado: null,
            pagina_origem: 1,
            confianca: "alta",
          },
          {
            nome: "Banheiro",
            area_m2: null,
            tipo_acabamento_informado: "Cerâmica",
            pagina_origem: 1,
            confianca: "baixa",
          },
        ],
      });

      const request = createPdfRequest({ fileName: "planta-aprovada.pdf" });
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiSuccessResponse;

      expect(response.status).toBe(200);
      expect(json.status).toBe("ok");
      expect(json.fileName).toBe("planta-aprovada.pdf");
      expect(json.data.projeto).toBe("Residencial Modelo");
      expect(json.data.ambientes).toHaveLength(3);

      // Validação do motor determinístico integrado
      expect(json.resultado.areaTotalM2).toBe(37.5);
      expect(json.resultado.itens.length).toBeGreaterThan(0);

      // Validação do auditor integrado (Banheiro sem área e Quarto 1 sem acabamento)
      expect(json.inconsistencias).toHaveLength(2);
      expect(json.inconsistencias[0].ambiente).toBe("Banheiro");
      expect(json.inconsistencias[0].tipo).toBe("AREA_AUSENTE");
      expect(json.inconsistencias[1].ambiente).toBe("Quarto 1");
      expect(json.inconsistencias[1].tipo).toBe("ACABAMENTO_AUSENTE");
    });
  });

  describe("Mapeamento de erros da camada de IA (ExtractionError)", () => {
    const errorScenarios: Array<{
      code: ExtractionErrorCode;
      expectedStatus: number;
      message: string;
    }> = [
      {
        code: "EMPTY_RESPONSE",
        expectedStatus: 502,
        message: "O provedor de IA retornou uma resposta vazia.",
      },
      {
        code: "INVALID_JSON",
        expectedStatus: 502,
        message: "O modelo retornou uma resposta em formato inválido.",
      },
      {
        code: "MODEL_NOT_FOUND",
        expectedStatus: 500,
        message: "O modelo de IA configurado não foi encontrado.",
      },
      {
        code: "NO_AMBIENTES_FOUND",
        expectedStatus: 422,
        message: "Nenhum ambiente pôde ser extraído da planta enviada.",
      },
      {
        code: "RATE_LIMITED",
        expectedStatus: 429,
        message: "Limite de requisições à API de IA excedido.",
      },
      {
        code: "SCHEMA_MISMATCH",
        expectedStatus: 422,
        message: "A resposta do modelo não atende ao schema esperado.",
      },
      {
        code: "TIMEOUT",
        expectedStatus: 504,
        message: "O processamento do PDF excedeu o tempo limite.",
      },
      {
        code: "UPSTREAM_ERROR",
        expectedStatus: 502,
        message: "Falha na comunicação com o serviço de IA.",
      },
    ];

    for (const scenario of errorScenarios) {
      it(`retorna status HTTP ${scenario.expectedStatus} para o erro ${scenario.code}`, async () => {
        mockedExtractAmbientes.mockRejectedValueOnce(
          new ExtractionError(scenario.message, scenario.code),
        );

        const request = createPdfRequest();
        const response = await POST(request);
        const json = (await response.json()) as ExtractApiErrorResponse;

        expect(response.status).toBe(scenario.expectedStatus);
        expect(json.status).toBe("error");
        expect(json.message).toBe(scenario.message);
      });
    }

    it("retorna status HTTP 500 com mensagem genérica para erros não esperados", async () => {
      mockedExtractAmbientes.mockRejectedValueOnce(
        new Error("Falha catastrófica de hardware"),
      );

      const request = createPdfRequest();
      const response = await POST(request);
      const json = (await response.json()) as ExtractApiErrorResponse;

      expect(response.status).toBe(500);
      expect(json.status).toBe("error");
      expect(json.message).toBe("Erro inesperado ao processar o PDF.");
    });
  });
});

describe("autorização antes da leitura de PDF", () => {
  it.each([401, 403, 503] as const)(
    "nega %s sem ler o corpo ou chamar IA",
    async (status) => {
      vi.mocked(getBetaAccess).mockResolvedValueOnce({
        authorized: false,
        status,
        message: "Acesso negado.",
      });
      const request = createPdfRequest();
      const read = vi.spyOn(request, "formData");
      vi.mocked(extractAmbientes).mockClear();
      const response = await POST(request);
      expect(response.status).toBe(status);
      expect(read).not.toHaveBeenCalled();
      expect(extractAmbientes).not.toHaveBeenCalled();
    },
  );
});
