import { GoogleGenAI, type GenerateContentConfig } from "@google/genai";
import type { ZodType } from "zod";
import { env } from "../config/env";

const gemini = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

export class GeminiOutputError extends Error {}

export async function generateGeminiJson<T>(
  prompt: string,
  schema: ZodType<T>,
  model = env.GEMINI_MODEL,
  config?: Pick<GenerateContentConfig, "responseJsonSchema" | "httpOptions">,
): Promise<T> {
  const response = await gemini.models.generateContent({
    model,
    contents: prompt,
    config: { responseMimeType: "application/json", ...config },
  });

  if (!response.text) {
    throw new GeminiOutputError("Gemini did not return a text response");
  }

  const text = response.text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    if (parsed.success) return parsed.data;
  } catch {
    throw new GeminiOutputError("Gemini returned invalid JSON");
  }
  throw new GeminiOutputError("Gemini returned JSON with an unexpected structure");
}
