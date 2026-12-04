import { z } from "zod";
import { generateGeminiJson } from "../lib/gemini";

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
  return generateGeminiJson(prompt, parsedResumeSchema);
}
