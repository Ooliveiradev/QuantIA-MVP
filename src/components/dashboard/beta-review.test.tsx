// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResultsDashboard } from "@/components/dashboard/results-dashboard";
import { MaterialsTable } from "@/components/dashboard/materials-table";
import { AmbientesTable } from "@/components/dashboard/ambientes-table";
import * as download from "@/lib/export/download";
import type { DadosExportacao } from "@/lib/export/types";

const resultado = { areaTotalM2: 10, areaComPerdaM2: 10.8, itens: [] };
const ambientes = [
  { nome: "Sala", area_m2: 10, tipo_acabamento_informado: "Porcelanato" },
];

describe("Revisão técnica da beta", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("mantém as quantidades salvas ao reabrir histórico com outro escopo ativo", () => {
    render(
      <ResultsDashboard
        fileName="historico.pdf"
        origem="historico"
        resultado={{
          ...resultado,
          itens: [
            {
              material: "Material salvo",
              quantidade: 42,
              unidade: "kg",
              memoria: "Memória original",
            },
          ],
        }}
        ambientes={ambientes}
        inconsistencias={[]}
        scopeItemIds={["piso"]}
        onReset={vi.fn()}
      />,
    );
    expect(screen.getByText("Material salvo")).toBeDefined();
    expect(screen.getByText("42,00")).toBeDefined();
    expect(screen.queryByText("Porcelanato")).toBeNull();
  });

  it("preserva divergências entre disciplinas após ajuste de premissas", () => {
    render(
      <ResultsDashboard
        fileName="multiplos.pdf"
        resultado={resultado}
        ambientes={ambientes}
        inconsistencias={[]}
        scopeItemIds={["piso"]}
        multiDocumento={{
          documentosProcessados: [],
          divergencias: [
            {
              ambiente: "Sala",
              areaArquiteturaM2: 10,
              areaDisciplinaM2: 20,
              disciplina: "eletrico",
              diferencaM2: 10,
              percentualDivergencia: 100,
            },
          ],
        }}
        onReset={vi.fn()}
      />,
    );
    const aviso = screen.getByRole("status");
    expect(aviso.textContent).toMatch(/Sala/);
    fireEvent.click(screen.getByRole("button", { name: "Ajustar premissas" }));
    fireEvent.change(screen.getByLabelText("Margem de Perda Global (%)"), {
      target: { value: "15" },
    });
    expect(screen.getByRole("status").textContent).toMatch(/Sala/);
  });

  it("distingue demonstração de leitura de PDF", () => {
    render(
      <ResultsDashboard
        fileName="amostra.pdf"
        origem="amostra"
        resultado={resultado}
        inconsistencias={[]}
        onReset={vi.fn()}
      />,
    );
    expect(screen.getByText(/Nenhum PDF foi analisado/)).toBeDefined();
    expect(screen.queryByText("processado com sucesso")).toBeNull();
  });

  it("abre premissas a partir de uma medição pendente", async () => {
    render(
      <ResultsDashboard
        fileName="planta.pdf"
        resultado={resultado}
        ambientes={ambientes}
        inconsistencias={[]}
        scopeItemIds={["alvenaria"]}
        onReset={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Revisar alvenaria/i }));
    expect(screen.getByLabelText(/Bloco cerâmico/)).toBeDefined();
    await waitFor(() =>
      expect(document.activeElement?.id).toBe("revisao-premissas"),
    );
  });

  it("exporta os mesmos valores da tela e memória após editar acabamento, área e perda", () => {
    const baixar = vi
      .spyOn(download, "baixarBlobNoNavegador")
      .mockImplementation(() => {});
    render(
      <ResultsDashboard
        fileName="planta.pdf"
        resultado={resultado}
        ambientes={ambientes}
        inconsistencias={[]}
        scopeItemIds={["piso"]}
        onReset={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Área de Sala"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("Acabamento de Sala"), {
      target: { value: "Cerâmica" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajustar premissas" }));
    fireEvent.change(screen.getByLabelText("Margem de Perda Global (%)"), {
      target: { value: "10" },
    });
    const material = screen.getByText("Cerâmica").closest("tr")!;
    expect(within(material).getByText("20,00")).toBeDefined();
    expect(within(material).getByText("22,00")).toBeDefined();
    fireEvent.click(within(material).getByRole("button"));
    expect(
      within(document.getElementById("memoria-calculo-0")!).getByText(
        "22,00 m²",
      ),
    ).toBeDefined();
    fireEvent.click(
      screen.getByRole("button", { name: /Exportar quantitativos/ }),
    );
    fireEvent.click(
      screen.getByRole("menuitem", { name: /Relatório Estruturado/ }),
    );
    const dados = JSON.parse(
      baixar.mock.calls[0][0] as string,
    ) as DadosExportacao;
    expect(dados.ambientes[0]).toMatchObject({
      area_m2: 20,
      tipo_acabamento_informado: "Cerâmica",
    });
    expect(dados.resultado.itens[0]).toMatchObject({
      quantidadeProjeto: 20,
      quantidadeCompra: 22,
    });
    expect(dados.premissas.margemPerdaPercentual).toBe(10);
    expect(dados.margemGlobalAtiva).toBe(true);
  });

  it("não apresenta grandeza-base em m² como quantidade de projeto em kg nem inventa origem ou confiança", () => {
    render(
      <MaterialsTable
        itens={[
          {
            material: "Argamassa",
            quantidade: 50,
            unidade: "kg",
            memoria: "Consumo parametrizado",
            memoriaEstruturada: {
              origem: { ambientes: [], paginas: [] },
              grandezaBase: 10,
              unidadeBase: "m²",
              perdaAplicadaPercentual: 0,
              grandezaComPerda: 10,
              textoFormatado: "Consumo parametrizado",
            },
          },
        ]}
      />,
    );
    expect(screen.queryByText("10,00")).toBeNull();
    expect(screen.getByText("Origem não informada")).toBeDefined();
    expect(screen.queryByText("Alta")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Memória de cálculo/ }));
    expect(screen.queryByText("Lido da Prancha")).toBeNull();
    expect(screen.queryByText("Atual")).toBeNull();
  });

  it("não atribui página fictícia a um ambiente manual nem aceita área negativa", () => {
    const onChange = vi.fn();
    render(<AmbientesTable ambientes={ambientes} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Área de Sala"), {
      target: { value: "-5" },
    });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Adicionar Cômodo/ }));
    expect(onChange.mock.calls[0][0][1].pagina_origem).toBeNull();
  });
});
