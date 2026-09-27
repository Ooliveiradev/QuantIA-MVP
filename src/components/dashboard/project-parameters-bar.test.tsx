// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProjectParametersBar } from "./project-parameters-bar";

describe("ProjectParametersBar Component (Issue #132)", () => {
  afterEach(cleanup);

  const premissasIniciais = {
    margemPerdaPercentual: 8,
    peDireitoM: 2.7,
    modoCalculo: "compra_canteiro" as const,
  };

  it("renderiza o cabeçalho e valores resumidos das premissas", () => {
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={vi.fn()}
        onReset={vi.fn()}
        isCustomizado={false}
      />,
    );

    expect(screen.getByText("Premissas de Obra")).toBeDefined();
    expect(screen.getByText("Premissas padrão")).toBeDefined();
    expect(
      screen.getByText(/Perdas padrão por material.*Pé-direito:.*2,70 m/i),
    ).toBeDefined();
  });

  it("expande os controles de ajuste ao clicar no botão", () => {
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={vi.fn()}
        onReset={vi.fn()}
        isCustomizado={false}
      />,
    );

    const btn = screen.getByRole("button", { name: /Ajustar premissas/i });
    fireEvent.click(btn);

    expect(screen.getByLabelText("Margem de Perda Global (%)")).toBeDefined();
    expect(
      screen.getByLabelText("Pé-Direito Padrão (h em metros)"),
    ).toBeDefined();
  });

  it("dispara onChange ao alterar a margem de perda", () => {
    const handleChange = vi.fn();
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={handleChange}
        onReset={vi.fn()}
        isCustomizado={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Ajustar premissas/i }));
    const inputPerda = screen.getByLabelText("Margem de Perda Global (%)");

    fireEvent.change(inputPerda, { target: { value: "12" } });

    expect(handleChange).toHaveBeenCalledWith({
      margemPerdaPercentual: 12,
      peDireitoM: 2.7,
      modoCalculo: "compra_canteiro",
    });
  });

  it("exibe botão de restaurar quando personalizado e dispara onReset", () => {
    const handleReset = vi.fn();
    render(
      <ProjectParametersBar
        premissas={{ margemPerdaPercentual: 15, peDireitoM: 3.0 }}
        onChange={vi.fn()}
        onReset={handleReset}
        isCustomizado={true}
      />,
    );

    expect(screen.getByText("Personalizado")).toBeDefined();
    const btnReset = screen.getByRole("button", { name: /Restaurar padrões/i });
    fireEvent.click(btnReset);
    expect(handleReset).toHaveBeenCalled();
  });

  it("exibe badge de pé-direito extraído de corte quando peDireitoExtraido é informado (Issue #96)", () => {
    render(
      <ProjectParametersBar
        premissas={{ margemPerdaPercentual: 8, peDireitoM: 2.8 }}
        onChange={vi.fn()}
        onReset={vi.fn()}
        isCustomizado={false}
        peDireitoExtraido={2.8}
      />,
    );

    expect(screen.getByText("Pé-direito extraído (2,80 m)")).toBeDefined();
  });

  it("permite alternar entre Regime Oficial SINAPI e Modo Compra", () => {
    const handleChange = vi.fn();
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={handleChange}
        onReset={vi.fn()}
        isCustomizado={false}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Ajustar premissas/i }));
    const btnSinapi = screen.getByRole("button", {
      name: /Modo Orçamento Oficial \/ SINAPI/i,
    });
    fireEvent.click(btnSinapi);

    expect(handleChange).toHaveBeenCalledWith({
      ...premissasIniciais,
      modoCalculo: "sinapi_oficial",
      margemPerdaPercentual: 8,
    });
  });

  it("permite margem zero no modo compra sem alterar o regime", () => {
    const handleChange = vi.fn();
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={handleChange}
        onReset={vi.fn()}
        isCustomizado={false}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Ajustar premissas/i }));
    fireEvent.change(screen.getByLabelText("Margem de Perda Global (%)"), {
      target: { value: "0" },
    });
    expect(handleChange).toHaveBeenCalledWith({
      ...premissasIniciais,
      margemPerdaPercentual: 0,
    });
  });

  it("permite ativar a margem global mesmo quando o valor permanece 8%", () => {
    const onToggle = vi.fn();
    render(
      <ProjectParametersBar
        premissas={premissasIniciais}
        onChange={vi.fn()}
        onReset={vi.fn()}
        isCustomizado={false}
        onToggleMargemGlobal={onToggle}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Ajustar premissas/i }));
    fireEvent.click(
      screen.getByLabelText("Aplicar esta margem a todos os materiais"),
    );
    expect(onToggle).toHaveBeenCalledWith(true);
  });
});
