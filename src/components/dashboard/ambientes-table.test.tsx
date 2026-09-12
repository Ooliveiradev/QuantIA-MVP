// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Ambiente } from "@/types/extraction";
import { AmbientesTable } from "./ambientes-table";

const AMBIENTES_TESTE: Ambiente[] = [
  {
    nome: "Sala de Estar",
    area_m2: 24.5,
    tipo_acabamento_informado: "Porcelanato 90x90",
    pavimento: "Térreo",
    pagina_origem: 1,
    confianca: "alta",
  },
  {
    nome: "Despensa",
    area_m2: null,
    tipo_acabamento_informado: null,
    pavimento: "Térreo",
    pagina_origem: 1,
    confianca: "media",
  },
];

describe("AmbientesTable Component (RF-05, RF-06 e RF-14)", () => {
  afterEach(cleanup);

  it("renderiza todos os ambientes e indicadores de contagem", () => {
    render(<AmbientesTable ambientes={AMBIENTES_TESTE} onChange={vi.fn()} />);

    expect(screen.getByText(/2 ambientes identificados/i)).toBeDefined();
    expect(screen.getByText(/1 com área/i)).toBeDefined();
    expect(screen.getByText(/1 requer atenção/i)).toBeDefined();
    expect(screen.getByDisplayValue("Sala de Estar")).toBeDefined();
    expect(screen.getByDisplayValue("Despensa")).toBeDefined();
  });

  it("permite editar a área de um ambiente e dispara onChange com confiança recalculada", () => {
    const handleChange = vi.fn();
    render(
      <AmbientesTable ambientes={AMBIENTES_TESTE} onChange={handleChange} />,
    );

    const inputAreaDespensa = screen.getByLabelText("Área de Despensa");
    fireEvent.change(inputAreaDespensa, { target: { value: "4.5" } });

    expect(handleChange).toHaveBeenCalled();
    const ambientesAtualizados = handleChange.mock.calls[0][0] as Ambiente[];
    expect(ambientesAtualizados[1].area_m2).toBe(4.5);
    // Ao preencher área válida, a confiança se torna alta
    expect(ambientesAtualizados[1].confianca).toBe("alta");
  });

  it("permite alterar o acabamento e o pavimento", () => {
    const handleChange = vi.fn();
    render(
      <AmbientesTable ambientes={AMBIENTES_TESTE} onChange={handleChange} />,
    );

    const inputAcabamento = screen.getByLabelText("Acabamento de Despensa");
    fireEvent.change(inputAcabamento, { target: { value: "Cerâmica 45x45" } });

    expect(handleChange).toHaveBeenCalled();
    const ambientesAtualizados = handleChange.mock.calls[0][0] as Ambiente[];
    expect(ambientesAtualizados[1].tipo_acabamento_informado).toBe("Cerâmica 45x45");
  });

  it("permite adicionar um novo cômodo manualmente", () => {
    const handleChange = vi.fn();
    render(
      <AmbientesTable ambientes={AMBIENTES_TESTE} onChange={handleChange} />,
    );

    const btnAdd = screen.getByRole("button", { name: /Adicionar Cômodo/i });
    fireEvent.click(btnAdd);

    expect(handleChange).toHaveBeenCalled();
    const ambientesAtualizados = handleChange.mock.calls[0][0] as Ambiente[];
    expect(ambientesAtualizados.length).toBe(3);
    expect(ambientesAtualizados[2].nome).toBe("Novo Cômodo 3");
  });

  it("permite remover um ambiente", () => {
    const handleChange = vi.fn();
    render(
      <AmbientesTable ambientes={AMBIENTES_TESTE} onChange={handleChange} />,
    );

    const btnRemove = screen.getByRole("button", { name: "Remover Despensa" });
    fireEvent.click(btnRemove);

    expect(handleChange).toHaveBeenCalled();
    const ambientesAtualizados = handleChange.mock.calls[0][0] as Ambiente[];
    expect(ambientesAtualizados.length).toBe(1);
    expect(ambientesAtualizados[0].nome).toBe("Sala de Estar");
  });

  it("filtra ambientes conforme o texto de busca", () => {
    render(<AmbientesTable ambientes={AMBIENTES_TESTE} onChange={vi.fn()} />);

    const inputFiltro = screen.getByPlaceholderText("Filtrar cômodos...");
    fireEvent.change(inputFiltro, { target: { value: "Despensa" } });

    expect(screen.getByLabelText("Nome do ambiente Despensa")).toBeDefined();
    expect(screen.queryByLabelText("Nome do ambiente Sala de Estar")).toBeNull();
  });
});
