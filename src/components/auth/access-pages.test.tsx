// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getBetaAccess: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));
vi.mock("@/components/auth/session-controls", () => ({
  SessionControls: () => <span>Controles de sessão</span>,
}));
vi.mock("@/components/reporte/report-issue-button", () => ({
  ReportIssueButton: () => <button>Reportar problema</button>,
}));
import { getBetaAccess } from "@/lib/auth/session";
import WorkspaceLayout from "@/app/app/layout";
import LoginPage from "@/app/login/page";

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("fronteira entre apresentação e workspace", () => {
  it.each([401, 403, 503] as const)(
    "layout recusa %s sem renderizar filhos privados",
    async (status) => {
      vi.mocked(getBetaAccess).mockResolvedValue({
        authorized: false,
        status,
        message: "negado",
      });
      await expect(
        WorkspaceLayout({ children: <p>Privado</p> }),
      ).rejects.toThrow(
        status === 403 ? "REDIRECT:/login?reason=denied" : "REDIRECT:/login",
      );
    },
  );
  it("renderiza workspace e reporte somente com autorização", async () => {
    vi.mocked(getBetaAccess).mockResolvedValue({
      authorized: true,
      userId: "beta-user",
    });
    render(await WorkspaceLayout({ children: <p>Privado</p> }));
    expect(screen.getByText("Privado")).toBeDefined();
    expect(
      screen.getByRole("button", { name: "Reportar problema" }),
    ).toBeDefined();
  });
  it("visitante recebe login e explicação de expiração", async () => {
    vi.mocked(getBetaAccess).mockResolvedValue({
      authorized: false,
      status: 401,
      message: "sessão",
    });
    render(
      await LoginPage({ searchParams: Promise.resolve({ reason: "expired" }) }),
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Sua sessão terminou",
    );
    expect(screen.getByLabelText("Senha")).toBeDefined();
  });
  it("indisponibilidade nega login e não expõe configuração", async () => {
    vi.mocked(getBetaAccess).mockResolvedValue({
      authorized: false,
      status: 503,
      message: "internal",
    });
    render(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(screen.getByRole("alert").textContent).toContain(
      "temporariamente indisponível",
    );
    expect(
      (screen.getByRole("button", { name: "Entrar" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
  it("usuário autorizado segue ao workspace", async () => {
    vi.mocked(getBetaAccess).mockResolvedValue({
      authorized: true,
      userId: "beta-user",
    });
    await expect(
      LoginPage({ searchParams: Promise.resolve({}) }),
    ).rejects.toThrow("REDIRECT:/app");
  });
});
