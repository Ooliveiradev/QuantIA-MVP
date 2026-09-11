// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScopeIndicator } from "./scope-indicator";
import { ScopeModal } from "./scope-modal";
import { DEFAULT_PRESET } from "@/lib/scope/presets";
import type { ActiveScope } from "@/types/scope";

describe("ScopeIndicator Component", () => {
  afterEach(cleanup);

  it("renderiza nome do escopo e quantidade de itens", () => {
    const activeScope: ActiveScope = {
      id: "padrao-completo",
      name: "Padrão Completo",
      itemIds: ["piso", "argamassa", "rejunte"],
      isCustom: false,
    };
    const onOpenModal = vi.fn();

    render(
      <ScopeIndicator activeScope={activeScope} onOpenModal={onOpenModal} />,
    );

    expect(screen.getByText("Padrão Completo")).toBeDefined();
    expect(screen.getByText("3 itens")).toBeDefined();

    const button = screen.getByRole("button", { name: /personalizar/i });
    fireEvent.click(button);

    expect(onOpenModal).toHaveBeenCalledTimes(1);
  });
});

describe("ScopeModal Component", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(cleanup);

  const mockActiveScope: ActiveScope = {
    id: DEFAULT_PRESET.id,
    name: DEFAULT_PRESET.name,
    itemIds: DEFAULT_PRESET.itemIds,
    isCustom: false,
  };

  it("renderiza modelos prontos sugeridos e itens categorizados", () => {
    render(
      <ScopeModal
        open={true}
        onOpenChange={vi.fn()}
        activeScope={mockActiveScope}
        userPresets={[]}
        onApplyScope={vi.fn()}
        onRefreshPresets={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Configurar Escopo de Quantificação"),
    ).toBeDefined();
    expect(screen.getByText("Modelos Sugeridos (Templates)")).toBeDefined();
    expect(screen.getByText("Pisos & Rodapés")).toBeDefined();
    expect(screen.getByText("Piso Cerâmico / Porcelanato")).toBeDefined();
  });

  it("permite selecionar modelo pronto de template e atualizar seleção", () => {
    render(
      <ScopeModal
        open={true}
        onOpenChange={vi.fn()}
        activeScope={mockActiveScope}
        userPresets={[]}
        onApplyScope={vi.fn()}
        onRefreshPresets={vi.fn()}
      />,
    );

    // Clica no template 'Paredes & Pintura'
    const templateButton = screen.getByRole("button", {
      name: /Paredes & Pintura/i,
    });
    fireEvent.click(templateButton);

    // Verifica contador de itens selecionados atualizado para 2
    expect(screen.getByText(/2 selecionados/i)).toBeDefined();
  });

  it("exibe feedback de erro caso tente aplicar sem nenhum item marcado", () => {
    render(
      <ScopeModal
        open={true}
        onOpenChange={vi.fn()}
        activeScope={mockActiveScope}
        userPresets={[]}
        onApplyScope={vi.fn()}
        onRefreshPresets={vi.fn()}
      />,
    );

    // Desmarca todos
    const uncheckAll = screen.getByRole("button", { name: /Desmarcar todos/i });
    fireEvent.click(uncheckAll);

    // Tenta aplicar
    const applyButton = screen.getByRole("button", { name: /^Aplicar Escopo$/i });
    fireEvent.click(applyButton);

    expect(
      screen.getByText("Selecione ao menos um item para quantificar."),
    ).toBeDefined();
  });

  it("permite aplicar de forma avulsa através de 'Usar apenas desta vez'", () => {
    const onApplyScope = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <ScopeModal
        open={true}
        onOpenChange={onOpenChange}
        activeScope={mockActiveScope}
        userPresets={[]}
        onApplyScope={onApplyScope}
        onRefreshPresets={vi.fn()}
      />,
    );

    const onceButton = screen.getByRole("button", {
      name: /Usar apenas desta vez/i,
    });
    fireEvent.click(onceButton);

    expect(onApplyScope).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Padrão Completo",
        itemIds: DEFAULT_PRESET.itemIds,
      }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("salva e aplica novo preset personalizado quando solicitado", () => {
    const onApplyScope = vi.fn();
    const onRefreshPresets = vi.fn();

    render(
      <ScopeModal
        open={true}
        onOpenChange={vi.fn()}
        activeScope={mockActiveScope}
        userPresets={[]}
        onApplyScope={onApplyScope}
        onRefreshPresets={onRefreshPresets}
      />,
    );

    // Marca opção para salvar preset
    const saveCheckbox = screen.getByLabelText(
      /Salvar esta combinação como meu preset personalizado/i,
    );
    fireEvent.click(saveCheckbox);

    // Preenche nome
    const nameInput = screen.getByPlaceholderText(/Ex: Meu Padrão Apartamento/i);
    fireEvent.change(nameInput, { target: { value: "Apartamento Modelo" } });

    // Clica em Salvar e Aplicar
    const saveButton = screen.getByRole("button", { name: /Salvar e Aplicar/i });
    fireEvent.click(saveButton);

    expect(onApplyScope).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Apartamento Modelo",
        isCustom: false,
      }),
    );
    expect(onRefreshPresets).toHaveBeenCalled();
  });
});
