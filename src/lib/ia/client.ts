import "server-only";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY!;

export const geminiClient = new GoogleGenAI({ apiKey });

// gemini-3.6-flash: suporta entrada multimodal (PDF) e Structured Output com bom custo/latência.
// gemini-2.5-flash foi descontinuado para novos usuários (erro 404 da API do Gemini).
export const GEMINI_MODEL = "gemini-3.6-flash";
