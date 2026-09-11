// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReportIssueModal } from "./report-issue-modal";

describe("ReportIssueModal Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renderiza o gatilho e abre o modal ao clicar", async () => {
    render(
      <ReportIssueModal>
        <button type="button">Abrir Reporte</button>
      </ReportIssueModal>,
    );

    const trigger = screen.getByRole("button", { name: /abrir reporte/i });
    expect(trigger).toBeDefined();

    fireEvent.click(trigger);

    expect(await screen.findByRole("dialog")).toBeDefined();
    expect(screen.getByText("Reportar problema")).toBeDefined();
    expect(screen.getByLabelText(/categoria do problema/i)).toBeDefined();
    expect(screen.getByLabelText(/descrição do ocorrido/i)).toBeDefined();
  });

  it("exibe aviso de erro quando a descrição tem menos de 5 caracteres", async () => {
    render(
      <ReportIssueModal open={true}>
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const textarea = screen.getByLabelText(/descrição do ocorrido/i);
    fireEvent.change(textarea, { target: { value: "abc" } });

    const submitBtn = screen.getByRole("button", { name: /enviar reporte/i });
    fireEvent.click(submitBtn);

    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByText(/pelo menos 5 caracteres/i)).toBeDefined();
  });

  it("exibe trava de consentimento LGPD ao selecionar arquivo de planta", async () => {
    render(
      <ReportIssueModal open={true}>
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const fileInput = screen.getByLabelText(/anexar planta em pdf/i) as HTMLInputElement;
    const mockFile = new File(["%PDF-1.4 mock content"], "planta.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(fileInput, { target: { files: [mockFile] } });

    expect(
      await screen.findByLabelText(/consentimento de privacidade/i),
    ).toBeDefined();
  });

  it("envia formulário com sucesso e exibe tela de confirmação", async () => {
    // Mock do fetch global
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        status: "ok",
        message: "Relato enviado com sucesso.",
        reporteId: "test-uuid-123",
      }),
    });

    render(
      <ReportIssueModal open={true}>
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const textarea = screen.getByLabelText(/descrição do ocorrido/i);
    fireEvent.change(textarea, {
      target: { value: "A área calculada está diferente da planta baixa." },
    });

    const submitBtn = screen.getByRole("button", { name: /enviar reporte/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText("Relato enviado com sucesso!")).toBeDefined();
    });
  });

  it("exibe e oculta o contexto técnico detalhado ao clicar no botão de expandir", async () => {
    render(
      <ReportIssueModal
        open={true}
        contextoTecnico={{
          projetoId: "Projeto Teste",
          promptVersion: "v3",
          geminiModel: "gemini-flash-lite-latest",
        }}
      >
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const toggleBtn = screen.getByText(/contexto técnico anexado automaticamente/i);
    expect(screen.queryByText(/versão prompt:/i)).toBeNull();

    fireEvent.click(toggleBtn);
    expect(screen.getByText(/versão prompt:/i)).toBeDefined();
    expect(screen.getByText("Projeto Teste")).toBeDefined();
  });

  it("exibe mensagem de erro quando a API retorna erro (400 ou 500)", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        status: "error",
        message: "Erro interno no servidor ao persistir reporte.",
      }),
    });

    render(
      <ReportIssueModal open={true}>
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const textarea = screen.getByLabelText(/descrição do ocorrido/i);
    fireEvent.change(textarea, {
      target: { value: "Descrição com tamanho válido para teste de erro de API." },
    });

    const submitBtn = screen.getByRole("button", { name: /enviar reporte/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText("Erro interno no servidor ao persistir reporte."),
      ).toBeDefined();
    });
  });

  it("exibe mensagem de erro quando ocorre falha de conexão na requisição", async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error("Network connection lost"));

    render(
      <ReportIssueModal open={true}>
        <button type="button">Abrir</button>
      </ReportIssueModal>,
    );

    const textarea = screen.getByLabelText(/descrição do ocorrido/i);
    fireEvent.change(textarea, {
      target: { value: "Descrição para testar falha de rede do fetch." },
    });

    const submitBtn = screen.getByRole("button", { name: /enviar reporte/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/falha de conexão com o servidor/i),
      ).toBeDefined();
    });
  });
});
