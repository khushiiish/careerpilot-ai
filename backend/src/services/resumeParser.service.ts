import { ApiError } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env";
import { GeminiOutputError, generateGeminiJson } from "../lib/gemini";
import logger from "../utils/logger";

const parsedResumeSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()),
  experience: z.array(z.object({
    title: z.string(),
    company: z.string(),
    duration: z.string(),
    highlights: z.array(z.string()),
  })),
  education: z.array(z.object({
    degree: z.string(),
    institution: z.string(),
    year: z.string(),
  })),
  totalYearsExperience: z.number().nonnegative(),
});

type ParsedResumeData = z.infer<typeof parsedResumeSchema>;
const fallbackModel = "gemini-3.1-flash-lite";
const generationConfig = {
  responseJsonSchema: z.toJSONSchema(parsedResumeSchema),
  httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
};

export class ResumeParsingUnavailableError extends Error {}

function shouldRetry(error: unknown): boolean {
  return error instanceof GeminiOutputError ||
    (error instanceof ApiError && (error.status === 404 || error.status === 429 || error.status >= 500)) ||
    (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError"));
}

const EXTRACTION_PROMPT = `You are a resume parsing engine.

Extract structured information from the resume text below.

Return ONLY valid JSON.
Do not return markdown.
Do not use code fences.
Do not add any explanation before or after the JSON.

The JSON must exactly match this structure:

{
  "summary": "2–3 sentence professional summary",
  "skills": ["skill1", "skill2"],
  "experience": [
    {
      "title": "",
      "company": "",
      "duration": "",
      "highlights": ["", ""]
    }
  ],
  "education": [
    {
      "degree": "",
      "institution": "",
      "year": ""
    }
  ],
  "totalYearsExperience": 0
}

Rules:
- Extract only information that is present in the resume.
- Do not invent skills, companies, job titles, education, or experience.
- If a field is not available, use an empty string or empty array.
- totalYearsExperience should be a number.
- Keep the summary professional and concise.

Resume text:
"""
{{RESUME_TEXT}}
"""
`;

export async function parseResumeWithGemini(resumeText: string): Promise<ParsedResumeData> {
  const prompt = EXTRACTION_PROMPT.replace("{{RESUME_TEXT}}", () => resumeText);
  const models = [...new Set([env.GEMINI_MODEL, fallbackModel])];

  for (const model of models) {
    try {
      return await generateGeminiJson(prompt, parsedResumeSchema, model, generationConfig);
    } catch (error) {
      logger.warn("Gemini résumé parsing attempt failed", {
        model,
        status: error instanceof ApiError ? error.status : undefined,
        errorType: error instanceof Error ? error.constructor.name : undefined,
      });
      if (!shouldRetry(error)) break;
    }
  }

  throw new ResumeParsingUnavailableError("Résumé parsing is temporarily unavailable. Please try again shortly.");
}
