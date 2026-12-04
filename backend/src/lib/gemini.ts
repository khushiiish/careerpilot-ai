import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";
import { env } from "../config/env";

const gemini = new GoogleGenAI({
  apiKey: env.GEMINI_API_KEY,
});

export async function generateGeminiJson<T>(prompt: string, schema: ZodType<T>): Promise<T> {
  const response = await gemini.models.generateContent({
    model: env.GEMINI_MODEL,
    contents: prompt,
    config: { responseMimeType: "application/json" },
  });

  if (!response.text) {
    throw new Error("Gemini did not return a text response");
  }

  const text = response.text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    if (parsed.success) return parsed.data;
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
  throw new Error("Gemini returned JSON with an unexpected structure");
}
