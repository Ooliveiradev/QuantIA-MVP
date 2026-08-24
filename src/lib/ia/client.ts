import "server-only";
import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY!;

export const geminiClient = new GoogleGenAI({ apiKey });

// gemini-2.5-flash: suporta entrada multimodal (PDF) e Structured Output com bom custo/latência.
export const GEMINI_MODEL = "gemini-2.5-flash";
