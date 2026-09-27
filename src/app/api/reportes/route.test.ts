import { beforeEach, describe, expect, it, vi } from "vitest";

// Mock de server-only para testes fora do Next.js runtime
vi.mock("server-only", () => ({}));
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY = "mock-service-role-key";

// Mock da persistência; a autorização de sessão é verificada separadamente.
const { mockAdminClient } = vi.hoisted(() => ({
  mockAdminClient: {
    from: vi.fn(() => ({
      insert: vi.fn().mockResolvedValue({ error: null }),
    })),
  },
}));
vi.mock("@/lib/supabase/server", () => ({
  supabaseAdmin: mockAdminClient,
  getSupabaseAdmin: vi.fn(() => mockAdminClient),
}));
vi.mock("@/lib/auth/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/auth/session")>()),
  getBetaAccess: vi
    .fn()
    .mockResolvedValue({ authorized: true, userId: "beta-user" }),
}));
vi.mock("@/lib/auth/guards", () => ({ guardIdentityRate: vi.fn(() => null) }));
import { getBetaAccess } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { POST } from "./route";
import { supabaseAdmin } from "@/lib/supabase/server";

function createJsonReporteRequest(
  body: Record<string, unknown>,
  options: { ip?: string; origin?: string; authHeader?: string } = {},
): Request {
  const ip = options.ip ?? `192.168.10.${Math.floor(Math.random() * 200) + 10}`;
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-forwarded-for": ip,
  };

  if (options.origin) {
    headers["origin"] = options.origin;
    headers["host"] = "localhost:3000";
  }

  if (options.authHeader) {
    headers["authorization"] = options.authHeader;
  }

  return new Request("http://localhost:3000/api/reportes", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function createMultipartReporteRequest(
  fields: Record<string, string>,
  file?: { name: string; content: string; type: string },
  options: { ip?: string; authHeader?: string } = {},
): Request {
  const ip = options.ip ?? `192.168.20.${Math.floor(Math.random() * 200) + 10}`;
  const formData = new FormData();

  for (const [key, value] of Object.entries(fields)) {
    formData.append(key, value);
  }

  if (file) {
    formData.append(
      "file",
      new File([file.content], file.name, { type: file.type }),
    );
  }

  const headers: Record<string, string> = {
    "x-forwarded-for": ip,
  };

  if (options.authHeader) {
    headers["authorization"] = options.authHeader;
  }

  return new Request("http://localhost:3000/api/reportes", {
    method: "POST",
    headers,
    body: formData,
  });
}

describe("Route Handler: POST /api/reportes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Validação de entrada via JSON", () => {
    it("cria reporte válido com sucesso (201)", async () => {
      const request = createJsonReporteRequest({
        tipoProblema: "area_incorreta",
        descricao:
          "A metragem quadrada da cozinha está com 10m2 em vez de 14m2.",
      });

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(201);
      expect(json.status).toBe("ok");
      expect(json.reporteId).toBeDefined();
    });

    it("rejeita categoria inválida com 400", async () => {
      const request = createJsonReporteRequest({
        tipoProblema: "problema_desconhecido",
        descricao: "Descrição com tamanho suficiente.",
      });

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toContain("Tipo de problema inválido");
    });

    it("rejeita descrição com menos de 5 caracteres com 400", async () => {
      const request = createJsonReporteRequest({
        tipoProblema: "falha_tecnica",
        descricao: "erro",
      });

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toContain("pelo menos 5 caracteres");
    });
  });

  describe("Envio com arquivo de planta e LGPD", () => {
    it("recusa anexos mesmo com consentimento, pois a beta não os armazena", async () => {
      const request = createMultipartReporteRequest(
        {
          tipoProblema: "ambiente_faltando",
          descricao:
            "A varanda gourmet não consta no levantamento de ambientes.",
          consentimentoPlanta: "true",
        },
        {
          name: "planta-teste.pdf",
          content: "%PDF-1.4 mock architectural plan content",
          type: "application/pdf",
        },
      );

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toContain("Anexos de planta");
    });

    it("rejeita envio com planta quando NÃO há consentimento explícito com 400", async () => {
      const request = createMultipartReporteRequest(
        {
          tipoProblema: "ambiente_faltando",
          descricao:
            "A varanda gourmet não consta no levantamento de ambientes.",
          consentimentoPlanta: "false",
        },
        {
          name: "planta-teste.pdf",
          content: "%PDF-1.4 mock architectural plan content",
          type: "application/pdf",
        },
      );

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
      expect(json.message).toContain("consentimento explícito");
    });

    it("rejeita arquivo que não seja PDF com 400", async () => {
      const request = createMultipartReporteRequest(
        {
          tipoProblema: "outro",
          descricao: "Testando envio com executável malicioso renomeado.",
          consentimentoPlanta: "true",
        },
        {
          name: "virus.exe",
          content: "MZ fake executable header",
          type: "application/octet-stream",
        },
      );

      const response = await POST(request);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.status).toBe("error");
    });
  });

  describe("Identificação de usuário autenticado", () => {
    it("usa a identidade da sessão, ignorando o cabeçalho Authorization", async () => {
      const request = createJsonReporteRequest(
        {
          tipoProblema: "erro_calculo",
          descricao:
            "Total de pisos cerâmicos calculado divergente da memória.",
        },
        {
          authHeader: "Bearer valid-user-token",
        },
      );

      const response = await POST(request);
      expect(response.status).toBe(201);

      // Verifica chamada ao supabaseAdmin com user_id preenchido
      expect(supabaseAdmin.from).toHaveBeenCalledWith("reportes");
    });
  });

  describe("Segurança de Origem e Rate Limit", () => {
    it("bloqueia requisição originada de domínio não autorizado (403)", async () => {
      const request = createJsonReporteRequest(
        {
          tipoProblema: "outro",
          descricao: "Tentativa de ataque CSRF de site malicioso.",
        },
        {
          origin: "https://site-malicioso.com",
        },
      );

      const response = await POST(request);
      expect(response.status).toBe(403);
    });

    it("bloqueia requisições quando o rate limit é atingido (429)", async () => {
      const fixedIp = "10.0.0.99";
      // Esgota as 10 requisições permitidas
      for (let i = 0; i < 10; i++) {
        const req = createJsonReporteRequest(
          {
            tipoProblema: "outro",
            descricao: "Relato válido para consumir cota de rate limit.",
          },
          { ip: fixedIp },
        );
        const res = await POST(req);
        expect(res.status).toBe(201);
      }

      // A 11ª requisição deve ser bloqueada com 429
      const blockedReq = createJsonReporteRequest(
        {
          tipoProblema: "outro",
          descricao: "Relato excedente que deve ser bloqueado com 429.",
        },
        { ip: fixedIp },
      );
      const blockedRes = await POST(blockedReq);
      expect(blockedRes.status).toBe(429);
      const json = await blockedRes.json();
      expect(json.message).toContain("Limite de requisições atingido");
    });
  });

  describe("Erros de parsing", () => {
    it("rejeita corpo com JSON inválido com 400", async () => {
      const req = new Request("http://localhost:3000/api/reportes", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": "10.0.0.1",
        },
        body: "invalid json string {",
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const json = await res.json();
      expect(json.status).toBe("error");
    });
  });
});

describe("persistência e acesso da beta", () => {
  const payload = {
    tipoProblema: "outro",
    descricao: "Um relato sem dados privados.",
  };

  it.each([401, 403, 503] as const)(
    "nega %s antes de ler ou persistir",
    async (status) => {
      vi.mocked(getBetaAccess).mockResolvedValueOnce({
        authorized: false,
        status,
        message: "Acesso negado.",
      });
      const request = createJsonReporteRequest(payload);
      const read = vi.spyOn(request, "json");
      mockAdminClient.from.mockClear();
      expect((await POST(request)).status).toBe(status);
      expect(read).not.toHaveBeenCalled();
      expect(mockAdminClient.from).not.toHaveBeenCalled();
    },
  );

  it("retorna indisponibilidade quando o banco não está configurado", async () => {
    vi.mocked(getSupabaseAdmin).mockReturnValueOnce(null);
    const response = await POST(createJsonReporteRequest(payload));
    expect(response.status).toBe(503);
    expect((await response.json()).reporteId).toBeUndefined();
  });

  it("não retorna sucesso nem vaza detalhes quando a gravação falha", async () => {
    mockAdminClient.from.mockReturnValueOnce({
      insert: vi
        .fn()
        .mockResolvedValue({ error: { message: "private-database-detail" } }),
    });
    const response = await POST(createJsonReporteRequest(payload));
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private-database-detail");
  });

  it("persiste exclusivamente o user_id autorizado no servidor", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mockAdminClient.from.mockReturnValueOnce({ insert });
    expect(
      (
        await POST(
          createJsonReporteRequest({ ...payload, user_id: "attacker" }),
        )
      ).status,
    ).toBe(201);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "beta-user", planta_nome: null }),
    );
  });
});
