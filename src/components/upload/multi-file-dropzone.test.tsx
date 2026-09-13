// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MultiFileDropzone } from "./multi-file-dropzone";

describe("MultiFileDropzone Component (Issue #87)", () => {
  afterEach(cleanup);

  it("renderiza a área de dropzone com suporte a múltiplos arquivos", () => {
    render(<MultiFileDropzone onProcessFiles={vi.fn()} />);
    expect(
      screen.getByText(/Arraste pranchas em PDF ou clique para selecionar múltiplos arquivos/i),
    ).toBeDefined();
    expect(
      screen.getByText(/Suporta Arquitetônico, Estrutural, Elétrico e Hidrossanitário/i),
    ).toBeDefined();
  });

  it("permite adicionar arquivos e alterar a disciplina selecionada", () => {
    const handleProcess = vi.fn();
    const { container } = render(<MultiFileDropzone onProcessFiles={handleProcess} />);

    const input = container.querySelector("input[type='file']") as HTMLInputElement;

    const file1 = new File(["dummy pdf"], "projeto_estrutural.pdf", {
      type: "application/pdf",
    });
    const file2 = new File(["dummy pdf"], "planta_arquitetura.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(input, {
      target: { files: [file1, file2] },
    });

    expect(screen.getByText(/Pranchas Selecionadas \(2\)/i)).toBeDefined();
    expect(screen.getByText("projeto_estrutural.pdf")).toBeDefined();
    expect(screen.getByText("planta_arquitetura.pdf")).toBeDefined();

    // Altera a disciplina do primeiro arquivo
    const selectEstrutural = screen.getByLabelText(
      /Disciplina para projeto_estrutural.pdf/i,
    ) as HTMLSelectElement;
    expect(selectEstrutural.value).toBe("estrutural");

    fireEvent.change(selectEstrutural, { target: { value: "eletrico" } });
    expect(selectEstrutural.value).toBe("eletrico");

    // Dispara o envio
    const btnEnviar = screen.getByRole("button", {
      name: /Processar 2 Prancha\(s\) Multi-Disciplinar/i,
    });
    fireEvent.click(btnEnviar);

    expect(handleProcess).toHaveBeenCalledTimes(1);
    expect(handleProcess).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ disciplina: "eletrico" }),
        expect.objectContaining({ disciplina: "arquitetura" }),
      ]),
      expect.any(String),
    );
  });
});
