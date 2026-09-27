// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MultiFileDropzone } from "./multi-file-dropzone";

describe("MultiFileDropzone Component (Issue #87)", () => {
  afterEach(cleanup);

  it("anuncia arquivos rejeitados e evita nomes duplicados sem perder os PDFs válidos", () => {
    const onProcess = vi.fn();
    render(<MultiFileDropzone onProcessFiles={onProcess} />);
    const pdf = new File(["%PDF-1.4"], "arquitetura.pdf", {
      type: "application/pdf",
    });
    fireEvent.change(screen.getByLabelText("Selecionar PDFs complementares"), {
      target: {
        files: [
          pdf,
          new File(["texto"], "notas.txt", { type: "text/plain" }),
          pdf,
        ],
      },
    });
    expect(screen.getByRole("alert").textContent).toMatch(
      /notas.txt.*formato PDF/,
    );
    expect(screen.getByRole("alert").textContent).toMatch(/já selecionado/);
    expect(
      screen
        .getByRole("button", { name: /Processar 1/ })
        .hasAttribute("disabled"),
    ).toBe(true);
    expect(onProcess).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Selecionar PDFs complementares"), {
      target: {
        files: [
          new File(["%PDF-1.4"], "estrutura.pdf", { type: "application/pdf" }),
        ],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: /Processar 2/ }));
    expect(onProcess.mock.calls[0][0]).toHaveLength(2);
  });

  it("anuncia PDF acima do limite efetivo por arquivo", () => {
    render(<MultiFileDropzone onProcessFiles={vi.fn()} />);
    const file = new File(["%PDF-"], "grande.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(screen.getByLabelText("Selecionar PDFs complementares"), {
      target: { files: [file] },
    });
    expect(screen.getByRole("alert").textContent).toMatch(
      /excede o limite de 10MB/,
    );
  });

  it("renderiza a área de dropzone com suporte a múltiplos arquivos", () => {
    render(<MultiFileDropzone onProcessFiles={vi.fn()} />);
    expect(
      screen.getByText(
        /Arraste pranchas em PDF ou clique para selecionar múltiplos arquivos/i,
      ),
    ).toBeDefined();
    expect(
      screen.getByText(
        /Suporta Arquitetônico, Estrutural, Elétrico e Hidrossanitário/i,
      ),
    ).toBeDefined();
  });

  it("permite adicionar arquivos e alterar a disciplina selecionada", () => {
    const handleProcess = vi.fn();
    const { container } = render(
      <MultiFileDropzone onProcessFiles={handleProcess} />,
    );

    const input = container.querySelector(
      "input[type='file']",
    ) as HTMLInputElement;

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
