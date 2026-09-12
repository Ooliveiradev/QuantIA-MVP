// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFileUpload } from "./use-file-upload";

describe("useFileUpload Hook", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("inicia no estado 'idle' com nome de arquivo nulo", () => {
    const { result } = renderHook(() => useFileUpload());

    expect(result.current.state).toEqual({ stage: "idle" });
    expect(result.current.selectedFileName).toBeNull();
  });

  it("rejeita arquivo com validação inválida e transiciona para 'error'", async () => {
    const { result } = renderHook(() => useFileUpload());

    const file = new File(["dummy"], "desenho.png", { type: "image/png" });

    await act(async () => {
      await result.current.selectFile(file);
    });

    expect(result.current.selectedFileName).toBe("desenho.png");
    expect(result.current.state).toEqual({
      stage: "error",
      message: "Envie um arquivo no formato PDF.",
    });
  });

  it("rejeita arquivo com extensão .pdf mas sem magic number %PDF- no cliente", async () => {
    const { result } = renderHook(() => useFileUpload());

    const file = new File(["not a real pdf content"], "falso.pdf", {
      type: "application/pdf",
    });

    await act(async () => {
      await result.current.selectFile(file);
    });

    expect(result.current.selectedFileName).toBe("falso.pdf");
    expect(result.current.state).toEqual({
      stage: "error",
      message: "Envie um arquivo no formato PDF.",
    });
  });

  it("processa com sucesso arquivo válido e transiciona para 'success'", async () => {
    const mockSuccessResponse = {
      status: "ok",
      fileName: "planta.pdf",
      fileSize: 1024,
      data: { projeto: "Teste", ambientes: [] },
      resultado: {
        areaTotalM2: 30,
        areaComPerdaM2: 32.4,
        itens: [],
      },
      inconsistencias: [],
    };

    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => mockSuccessResponse,
    });

    const { result } = renderHook(() => useFileUpload());
    const file = new File(["%PDF-1.4 mock"], "planta.pdf", {
      type: "application/pdf",
    });

    await act(async () => {
      await result.current.selectFile(file);
    });

    expect(result.current.state.stage).toBe("success");
    if (result.current.state.stage === "success") {
      expect(result.current.state.fileName).toBe("planta.pdf");
      expect(result.current.state.resultado.areaTotalM2).toBe(30);
      expect(result.current.state.inconsistencias).toEqual([]);
      expect(result.current.state.extractionData).toEqual({
        projeto: "Teste",
        ambientes: [],
      });
    }
  });

  it("captura erro retornado pela API e transiciona para 'error'", async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      json: async () => ({
        status: "error",
        message: "Arquivo PDF corrompido ou protegido por senha.",
      }),
    });

    const { result } = renderHook(() => useFileUpload());
    const file = new File(["%PDF-1.4 mock"], "planta.pdf", {
      type: "application/pdf",
    });

    await act(async () => {
      await result.current.selectFile(file);
    });

    expect(result.current.state).toEqual({
      stage: "error",
      message: "Arquivo PDF corrompido ou protegido por senha.",
    });
  });

  it("trata erro de rede e exibe mensagem informativa", async () => {
    global.fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error("Network connection failure"));

    const { result } = renderHook(() => useFileUpload());
    const file = new File(["%PDF-1.4 mock"], "planta.pdf", {
      type: "application/pdf",
    });

    await act(async () => {
      await result.current.selectFile(file);
    });

    expect(result.current.state).toEqual({
      stage: "error",
      message:
        "Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.",
    });
  });

  it("retorna ao estado 'idle' ao chamar reset", async () => {
    const { result } = renderHook(() => useFileUpload());
    const file = new File(["dummy"], "errado.txt", { type: "text/plain" });

    await act(async () => {
      await result.current.selectFile(file);
    });
    expect(result.current.state.stage).toBe("error");

    act(() => {
      result.current.reset();
    });

    expect(result.current.state).toEqual({ stage: "idle" });
    expect(result.current.selectedFileName).toBeNull();
  });

  it("carrega projeto de amostra com 1 clique e transiciona para 'success'", () => {
    const { result } = renderHook(() => useFileUpload());
    const sampleMock = {
      id: "teste-amostra",
      titulo: "Casa Amostra",
      descricao: "Descricao teste",
      tipo: "casa" as const,
      areaAproximadaM2: 80,
      fileName: "amostra.pdf",
      ambientes: [
        {
          nome: "Sala",
          area_m2: 30,
          tipo_acabamento_informado: "Porcelanato 90x90",
        },
      ],
    };

    act(() => {
      result.current.loadSampleProject(sampleMock);
    });

    expect(result.current.state.stage).toBe("success");
    if (result.current.state.stage === "success") {
      expect(result.current.state.fileName).toBe("amostra.pdf");
      expect(result.current.state.resultado.areaTotalM2).toBe(30);
    }
  });

  it("carrega item do histórico e transiciona para 'success'", () => {
    const { result } = renderHook(() => useFileUpload());
    const itemHistoricoMock = {
      id: "hist_123",
      fileName: "salvo.pdf",
      timestamp: "2026-09-11T20:00:00.000Z",
      areaTotalM2: 50,
      ambientesCount: 2,
      resultado: { areaTotalM2: 50, areaComPerdaM2: 54, itens: [] },
      ambientes: [],
      inconsistencias: [],
    };

    act(() => {
      result.current.loadHistoryProject(itemHistoricoMock);
    });

    expect(result.current.state.stage).toBe("success");
    if (result.current.state.stage === "success") {
      expect(result.current.state.fileName).toBe("salvo.pdf");
      expect(result.current.state.resultado.areaTotalM2).toBe(50);
    }
  });
});
