import "server-only";
import { geminiClient, GEMINI_MODEL } from "./client";
import { extractAmbientes } from "./extract";
import { inferirDisciplinaPorNomeArquivo } from "./disciplinas/classificador";
import {
  PROMPT_ESTRUTURAL,
  SCHEMA_ESTRUTURAL,
  parsearExtracaoEstrutural,
} from "./disciplinas/estrutural";
import {
  PROMPT_ELETRICO,
  SCHEMA_ELETRICO,
  parsearExtracaoEletrico,
} from "./disciplinas/eletrico";
import {
  PROMPT_HIDROSSANITARIO,
  SCHEMA_HIDROSSANITARIO,
  parsearExtracaoHidrossanitario,
} from "./disciplinas/hidrossanitario";
import { reconciliarDisciplinas } from "./reconciliador";
import type {
  DisciplinaDocumento,
  DocumentoProcessadoInfo,
  ExtracaoMultiDocumento,
} from "@/types/multidocumento";

export interface DocumentoEntradaMulti {
  buffer: Buffer;
  nomeArquivo: string;
  tamanhoBytes: number;
  disciplina?: DisciplinaDocumento;
}

export interface MultiExtractOptions {
  timeoutMs?: number;
}

/**
 * Orquestrador do Agente Extrator Multi-Documento (Issue #87).
 * Processa pranchas de múltiplas disciplinas (Arquitetura, Estrutural, Elétrica, Hidrossanitária),
 * reconcilia dados e identifica divergências.
 */
export async function extrairMultiDocumentos(
  documentos: readonly DocumentoEntradaMulti[],
  options?: MultiExtractOptions,
): Promise<ExtracaoMultiDocumento> {
  const resultado: ExtracaoMultiDocumento = {
    projeto: null,
    documentosProcessados: [],
    divergencias: [],
  };

  const client = geminiClient;

  for (const doc of documentos) {
    const disciplina: DisciplinaDocumento =
      doc.disciplina || inferirDisciplinaPorNomeArquivo(doc.nomeArquivo);

    const docInfo: DocumentoProcessadoInfo = {
      nome: doc.nomeArquivo,
      disciplina,
      tamanhoBytes: doc.tamanhoBytes,
    };
    resultado.documentosProcessados.push(docInfo);

    if (disciplina === "arquitetura") {
      const arq = await extractAmbientes(doc.buffer, {
        timeoutMs: options?.timeoutMs,
      });
      resultado.arquitetura = arq;
      if (arq.projeto && !resultado.projeto) {
        resultado.projeto = arq.projeto;
      }
    } else {
      // Para disciplinas complementares, processa com o prompt e schema correspondentes
      let promptText = "";
      let responseSchema: import("@google/genai").Schema;

      if (disciplina === "estrutural") {
        promptText = PROMPT_ESTRUTURAL;
        responseSchema = SCHEMA_ESTRUTURAL;
      } else if (disciplina === "eletrico") {
        promptText = PROMPT_ELETRICO;
        responseSchema = SCHEMA_ELETRICO;
      } else {
        promptText = PROMPT_HIDROSSANITARIO;
        responseSchema = SCHEMA_HIDROSSANITARIO;
      }

      try {
        const geminiPromise = client.models.generateContent({
          model: GEMINI_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                {
                  inlineData: {
                    mimeType: "application/pdf",
                    data: doc.buffer.toString("base64"),
                  },
                },
                { text: promptText },
              ],
            },
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.1,
          },
        });

        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error("Timeout ao processar documento complementar")),
            options?.timeoutMs ?? 50_000,
          ),
        );

        const response = await Promise.race([geminiPromise, timeoutPromise]);
        const jsonText = response.text ?? "{}";
        const parsed = JSON.parse(jsonText);

        if (disciplina === "estrutural") {
          resultado.estrutural = parsearExtracaoEstrutural(parsed);
          if (resultado.estrutural.projeto && !resultado.projeto) {
            resultado.projeto = resultado.estrutural.projeto;
          }
        } else if (disciplina === "eletrico") {
          resultado.eletrico = parsearExtracaoEletrico(parsed);
          if (resultado.eletrico.projeto && !resultado.projeto) {
            resultado.projeto = resultado.eletrico.projeto;
          }
        } else if (disciplina === "hidrossanitario") {
          resultado.hidrossanitario = parsearExtracaoHidrossanitario(parsed);
          if (resultado.hidrossanitario.projeto && !resultado.projeto) {
            resultado.projeto = resultado.hidrossanitario.projeto;
          }
        }
      } catch (err) {
        // Fallback resiliente: falhas pontuais em disciplinas complementares não barram o fluxo
        console.warn(
          `[Multi-Documento] Falha ao extrair disciplina ${disciplina} do arquivo ${doc.nomeArquivo}:`,
          err,
        );
      }
    }
  }

  // Executa reconciliação de ambientes e medidas entre a arquitetura e complementares
  resultado.divergencias = reconciliarDisciplinas({
    arquitetura: resultado.arquitetura,
    estrutural: resultado.estrutural,
    eletrico: resultado.eletrico,
    hidrossanitario: resultado.hidrossanitario,
  });

  return resultado;
}
