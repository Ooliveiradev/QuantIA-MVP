import { describe, expect, it } from "vitest";
import {
  reporteSchema,
  sanitizeContextoTecnico,
  tipoProblemaSchema,
} from "./validation";

describe("Validação de Reporte (Zod)", () => {
  describe("tipoProblemaSchema", () => {
    it("aceita categorias válidas", () => {
      const validos = [
        "area_incorreta",
        "ambiente_faltando",
        "acabamento_errado",
        "erro_calculo",
        "falha_tecnica",
        "outro",
      ];
      for (const tipo of validos) {
        expect(tipoProblemaSchema.safeParse(tipo).success).toBe(true);
      }
    });

    it("rejeita categorias desconhecidas", () => {
      const resultado = tipoProblemaSchema.safeParse("categoria_inexistente");
      expect(resultado.success).toBe(false);
    });
  });

  describe("reporteSchema", () => {
    it("valida reporte sem planta com sucesso", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "area_incorreta",
        descricao: "A área da sala veio 15m2 quando na planta está 20m2.",
      });

      expect(resultado.success).toBe(true);
      if (resultado.success) {
        expect(resultado.data.incluiPlanta).toBe(false);
        expect(resultado.data.consentimentoPlanta).toBe(false);
      }
    });

    it("rejeita descrição com menos de 5 caracteres", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "erro_calculo",
        descricao: "ops",
      });

      expect(resultado.success).toBe(false);
      if (!resultado.success) {
        expect(resultado.error.issues[0]?.message).toContain(
          "pelo menos 5 caracteres",
        );
      }
    });

    it("rejeita descrição com mais de 2000 caracteres", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "outro",
        descricao: "a".repeat(2001),
      });

      expect(resultado.success).toBe(false);
    });

    it("aprova reporte com planta quando há consentimento explícito", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "ambiente_faltando",
        descricao: "O lavabo não apareceu na lista de ambientes.",
        incluiPlanta: true,
        consentimentoPlanta: true,
      });

      expect(resultado.success).toBe(true);
    });

    it("rejeita reporte com planta quando NÃO há consentimento explícito", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "ambiente_faltando",
        descricao: "O lavabo não apareceu na lista de ambientes.",
        incluiPlanta: true,
        consentimentoPlanta: false,
      });

      expect(resultado.success).toBe(false);
      if (!resultado.success) {
        const consentError = resultado.error.issues.find(
          (issue) => issue.path.includes("consentimentoPlanta"),
        );
        expect(consentError).toBeDefined();
        expect(consentError?.message).toContain("consentimento explícito");
      }
    });

    it("aceita contexto técnico estruturado", () => {
      const resultado = reporteSchema.safeParse({
        tipoProblema: "erro_calculo",
        descricao: "O cálculo da argamassa parece muito abaixo do esperado.",
        contextoTecnico: {
          projetoId: "Residencial Jardins",
          promptVersion: "v3",
          geminiModel: "gemini-flash-lite-latest",
          extracaoJson: { ambientes: [{ nome: "Sala", area_m2: 25 }] },
          resultadoCalculo: { areaTotalM2: 25 },
          inconsistencias: [],
          timestamp: new Date().toISOString(),
        },
      });

      expect(resultado.success).toBe(true);
    });
  });

  describe("sanitizeContextoTecnico", () => {
    it("remove credenciais e tokens expostos", () => {
      const fakeGeminiKey = ["AIza", "SyD-TEST_KEY_FOR_TESTING_PURPOSES12"].join("");
      const fakeServiceRole = ["sb_secret_", "9876543210abcdef"].join("");
      const fakeBearerToken = ["Bearer", " eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"].join("");

      const contextoComSegredo = {
        projetoId: "Projeto Secreto",
        extracaoJson: {
          tokenVazado: fakeBearerToken,
          chaveGemini: fakeGeminiKey,
          serviceRole: fakeServiceRole,
        },
        timestamp: "2026-09-11T00:00:00.000Z",
      };

      const sanitizado = sanitizeContextoTecnico(contextoComSegredo);
      const jsonStr = JSON.stringify(sanitizado);

      expect(jsonStr).not.toContain(fakeGeminiKey);
      expect(jsonStr).not.toContain(fakeServiceRole);
      expect(jsonStr).not.toContain(fakeBearerToken);
      expect(jsonStr).toContain("[REDACTED_SECRET]");
    });

    it("retorna null se contexto for indefinido", () => {
      expect(sanitizeContextoTecnico(undefined)).toBeNull();
    });
  });
});
