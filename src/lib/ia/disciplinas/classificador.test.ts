import { describe, expect, it } from "vitest";
import { inferirDisciplinaPorNomeArquivo } from "./classificador";

describe("Classificador de Disciplinas por Nome de Arquivo (Issue #87)", () => {
  it("classifica pranchas arquitetônicas", () => {
    expect(inferirDisciplinaPorNomeArquivo("Planta_Baixa_Terreo.pdf")).toBe("arquitetura");
    expect(inferirDisciplinaPorNomeArquivo("layout_mobiliario.pdf")).toBe("arquitetura");
    expect(inferirDisciplinaPorNomeArquivo("PROJETO_ARQUITETONICO_REV02.pdf")).toBe("arquitetura");
  });

  it("classifica pranchas estruturais", () => {
    expect(inferirDisciplinaPorNomeArquivo("PROJETO_ESTRUTURAL_VIGAS.pdf")).toBe("estrutural");
    expect(inferirDisciplinaPorNomeArquivo("formas_e_armacao_lajes.pdf")).toBe("estrutural");
    expect(inferirDisciplinaPorNomeArquivo("concreto_armado_pilares.pdf")).toBe("estrutural");
    expect(inferirDisciplinaPorNomeArquivo("fundacao_sapatas.pdf")).toBe("estrutural");
  });

  it("classifica pranchas elétricas", () => {
    expect(inferirDisciplinaPorNomeArquivo("projeto_eletrico_iluminacao.pdf")).toBe("eletrico");
    expect(inferirDisciplinaPorNomeArquivo("diagrama_unifilar_quadro.pdf")).toBe("eletrico");
    expect(inferirDisciplinaPorNomeArquivo("instalacoes_eletricas_tomadas.pdf")).toBe("eletrico");
  });

  it("classifica pranchas hidrossanitárias", () => {
    expect(inferirDisciplinaPorNomeArquivo("projeto_hidrossanitario_esgoto.pdf")).toBe("hidrossanitario");
    expect(inferirDisciplinaPorNomeArquivo("tubulacao_agua_fria.pdf")).toBe("hidrossanitario");
    expect(inferirDisciplinaPorNomeArquivo("drenagem_pluvial.pdf")).toBe("hidrossanitario");
    expect(inferirDisciplinaPorNomeArquivo("isometria_sanitaria.pdf")).toBe("hidrossanitario");
  });

  it("usa arquitetura como fallback seguro para arquivos genéricos", () => {
    expect(inferirDisciplinaPorNomeArquivo("desenho_01.pdf")).toBe("arquitetura");
    expect(inferirDisciplinaPorNomeArquivo("documento.pdf")).toBe("arquitetura");
  });
});
