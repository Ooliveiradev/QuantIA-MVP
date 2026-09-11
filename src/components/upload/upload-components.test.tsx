// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UploadError } from "./upload-error";
import { UploadStageIndicator } from "./upload-stage-indicator";
import { UploadCard } from "./upload-card";

describe("UploadCard Component", () => {
  afterEach(cleanup);

  it("renderiza o indicador de escopo minimalista junto com a dropzone", () => {
    render(<UploadCard />);
    expect(screen.getByTestId("scope-indicator")).toBeDefined();
    expect(screen.getByText("Escopo:")).toBeDefined();
    expect(screen.getByText("Padrão Completo")).toBeDefined();
    expect(screen.getByText(/Arraste sua planta baixa aqui/i)).toBeDefined();
  });
});

describe("UploadError Component", () => {
  afterEach(cleanup);

  it("renderiza mensagem de erro e botão de tentar novamente", () => {
    const onRetry = vi.fn();
    render(<UploadError message="Arquivo inválido." onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByText("Arquivo inválido.")).toBeDefined();

    const button = screen.getByRole("button", { name: /tentar novamente/i });
    fireEvent.click(button);

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("UploadStageIndicator Component", () => {
  afterEach(cleanup);

  it("renderiza texto correto para o estágio 'uploading'", () => {
    render(<UploadStageIndicator stage="uploading" />);
    expect(screen.getByRole("status")).toBeDefined();
    expect(screen.getByText("Enviando projeto...")).toBeDefined();
  });

  it("renderiza texto correto para o estágio 'analyzing'", () => {
    render(<UploadStageIndicator stage="analyzing" />);
    expect(screen.getByText("Analisando ambientes...")).toBeDefined();
  });

  it("renderiza texto correto para o estágio 'calculating'", () => {
    render(<UploadStageIndicator stage="calculating" />);
    expect(screen.getByText("Calculando materiais...")).toBeDefined();
  });
});
