import "server-only";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY!;

export const geminiClient = new GoogleGenAI({ apiKey });

/**
 * Modelo usado na extração. Configurável por ambiente:
 * Adotamos por padrão um modelo lite (`gemini-flash-lite-latest`) que não consome
 * tokens de raciocínio (thoughtsTokenCount = 0), reduzindo a latência de 56s para ~8s
 * e eliminando o risco de TIMEOUT na rota HTTP (issue #78).
 * A variável de ambiente GEMINI_MODEL permite customização operacional sem novo deploy.
 */
// `||` e não `??`: o .env.example traz a chave vazia, e "" não pode virar nome de modelo.
export const GEMINI_MODEL =
  process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest";
