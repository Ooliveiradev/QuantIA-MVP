// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { ItemCalculo } from "@/types/calculo";
import { MaterialsTable } from "./materials-table";

const ITENS_EXEMPLO: ItemCalculo[] = [
  {
    material: "Porcelanato 90x90",
    quantidade: 38.88,
    unidade: "m²",
    memoria:
      "Soma das áreas (Sala 24,00 m² + Quarto 12,00 m²) = 36,00 m². + 8,00% de perda (SINAPI / Caixa) = 38,88 m².",
    memoriaEstruturada: {
      origem: {
        ambientes: ["Sala", "Quarto"],
        paginas: [1],
        classeDado: "lido",
      },
      grandezaBase: 36,
      unidadeBase: "m²",
      perdaAplicadaPercentual: 8,
      grandezaComPerda: 38.88,
      composicao: {
        fonte: "SINAPI / Caixa",
        codigo: "87879",
        dataVigencia: "2026-08",
      },
      textoFormatado:
        "Soma das áreas (Sala 24,00 m² + Quarto 12,00 m²) = 36,00 m². + 8,00% de perda (SINAPI / Caixa) = 38,88 m².",
    },
  },
  {
    material: "Argamassa Colante ACIII",
    quantidade: 194.4,
    unidade: "kg",
    memoria:
      "38,88 m² com perda × consumo de 5,00 kg/m² (TCPO PINI) = 194,40 kg.",
  },
  {
    material: "Rejunte",
    quantidade: 19.44,
    unidade: "kg",
    memoria:
      "38,88 m² com perda × consumo de 0,50 kg/m² (especificação técnica) = 19,44 kg.",
  },
];

describe("MaterialsTable Component", () => {
  afterEach(cleanup);

  it("renderiza os cabeçalhos padrão da tabela quantitativa", () => {
    render(<MaterialsTable itens={ITENS_EXEMPLO} />);

    expect(
      screen.getByRole("columnheader", { name: "Material" }),
    ).toBeDefined();
    expect(
      screen.getByRole("columnheader", { name: "Qtd. Projeto" }),
    ).toBeDefined();
    expect(
      screen.getByRole("columnheader", { name: "Qtd. Compra" }),
    ).toBeDefined();
    expect(screen.getByRole("columnheader", { name: "Unidade" })).toBeDefined();
    expect(
      screen.getByRole("columnheader", { name: "Confiança" }),
    ).toBeDefined();
  });

  it("renderiza todos os materiais e suas respectivas quantidades formatadas", () => {
    render(<MaterialsTable itens={ITENS_EXEMPLO} />);

    expect(screen.getByText("Porcelanato 90x90")).toBeDefined();
    expect(screen.getByText("38,88")).toBeDefined();
    expect(screen.getAllByText("m²")[0]).toBeDefined();

    expect(screen.getByText("Argamassa Colante ACIII")).toBeDefined();
    expect(screen.getByText("194,40")).toBeDefined();

    expect(screen.getByText("Rejunte")).toBeDefined();
    expect(screen.getByText("19,44")).toBeDefined();
  });

  it("expande a memória de cálculo ao clicar na linha e recolhe no segundo clique", () => {
    render(<MaterialsTable itens={ITENS_EXEMPLO} />);

    const rows = screen.getAllByRole("button");
    const row = rows[0];
    expect(row.getAttribute("aria-expanded")).toBe("false");

    // Primeiro clique: expande a memória
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByText(/Soma das áreas \(Sala 24,00 m² \+ Quarto 12,00 m²\)/i),
    ).toBeDefined();

    // Segundo clique: recolhe a memória
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("false");
    expect(
      screen.queryByText(
        /Soma das áreas \(Sala 24,00 m² \+ Quarto 12,00 m²\)/i,
      ),
    ).toBeNull();
  });

  it("suporta expansão e recolhimento via teclado (tecla Enter e Espaço)", () => {
    render(<MaterialsTable itens={ITENS_EXEMPLO} />);

    const rows = screen.getAllByRole("button");
    const row = rows[1]; // Argamassa Colante ACIII

    // Pressionar Enter
    fireEvent.keyDown(row, { key: "Enter" });
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(
      screen.getByText(/38,88 m² com perda × consumo de 5,00 kg\/m²/i),
    ).toBeDefined();

    // Pressionar Espaço para recolher
    fireEvent.keyDown(row, { key: " " });
    expect(row.getAttribute("aria-expanded")).toBe("false");
  });

  it("renderiza tabela vazia sem erros quando a lista de itens está vazia", () => {
    const { container } = render(<MaterialsTable itens={[]} />);
    expect(container.querySelector("table")).toBeDefined();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("renderiza os 4 cards da memória de cálculo estruturada quando disponível (Issue #139)", () => {
    render(<MaterialsTable itens={ITENS_EXEMPLO} />);

    const rows = screen.getAllByRole("button");
    fireEvent.click(rows[0]); // Porcelanato com memoriaEstruturada

    expect(screen.getByText("Origem dos Dados")).toBeDefined();
    expect(screen.getByText("Lido da Prancha")).toBeDefined();
    expect(screen.getByText("Grandeza Base & Perda")).toBeDefined();
    expect(screen.getByText("Composição Normativa")).toBeDefined();
    expect(
      screen.getByText("Fórmula e Cadeia de Cálculo Auditável:"),
    ).toBeDefined();
    expect(screen.getByText("SINAPI / Caixa")).toBeDefined();
    expect(screen.getByText("36,00 m²")).toBeDefined();
    expect(screen.getByText("38,88 m²")).toBeDefined();
    expect(screen.getByText("+8,0%")).toBeDefined();
  });

  it("renderiza Qtd. Projeto e Qtd. Compra quando ambas estão informadas", () => {
    const itemComProjeto: ItemCalculo[] = [
      {
        material: "Piso Porcelanato 80x80",
        quantidadeProjeto: 50.0,
        quantidade: 50.0,
        quantidadeCompra: 54.0,
        modoCalculo: "sinapi_oficial",
        unidade: "m²",
        memoria: "50m² + 8% perda = 54m²",
      },
    ];

    render(<MaterialsTable itens={itemComProjeto} />);

    expect(screen.getByText("Piso Porcelanato 80x80")).toBeDefined();
    expect(screen.getByText("50,00")).toBeDefined();
    expect(screen.getByText("54,00")).toBeDefined();
  });
});
