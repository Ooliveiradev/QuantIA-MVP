import "server-only";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY!;

export const geminiClient = new GoogleGenAI({ apiKey });

/**
 * Modelo usado na extração. Configurável por ambiente de propósito: o Google
 * descontinua modelos sem aviso prévio para contas novas, e quando isso
 * aconteceu com `gemini-2.5-flash` foi preciso alterar código e refazer deploy
 * para voltar a funcionar (issue #75). Com a variável, a troca é operacional.
 */
// `||` e não `??`: o .env.example traz a chave vazia, e "" não pode virar nome de modelo.
export const GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.6-flash";
