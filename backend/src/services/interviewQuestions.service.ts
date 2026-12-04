import { z } from "zod";
import { generateGeminiJson } from "../lib/gemini";

const interviewQuestionsSchema = z.object({
  questions: z.array(z.object({
    category: z.string(),
    question: z.string(),
    difficulty: z.enum(["easy", "medium", "hard"]),
    tip: z.string(),
  })).min(1),
  focusAreas: z.array(z.string()),
});

type InterviewQuestionResult = z.infer<typeof interviewQuestionsSchema>;

const INTERVIEW_PROMPT = `You are an expert technical interviewer. Generate interview questions for a candidate based on the job description and their skill gaps.

Job description summary:
{{JOB_DESCRIPTION}}

Candidate's missing skills:
{{MISSING_SKILLS}}

Candidate's matched skills:
{{MATCHED_SKILLS}}

Return ONLY valid JSON (no markdown fences, no preamble) with this exact shape:

{
  "questions": [
    {
      "category": "Technical",
      "question": "...",
      "difficulty": "medium",
      "tip": "What to focus on when answering this"
    }
  ],
  "focusAreas": ["area1", "area2"]
}

Rules:
- Generate exactly 8 questions total
- Mix of categories: Technical, Behavioral, System Design, Problem Solving
- Mix of difficulties: 2 easy, 4 medium, 2 hard
- Focus questions on both matched skills (to confirm depth) and missing skills (to probe gaps)
- tip should be 1 sentence of actionable advice for answering
- focusAreas: 3-4 key topics the candidate should study before this interview`;

export async function generateInterviewQuestions(
  jobDescription: string,
  matchedSkills: string[],
  missingSkills: string[]
): Promise<InterviewQuestionResult> {
  const prompt = INTERVIEW_PROMPT
    .replace("{{JOB_DESCRIPTION}}", () => jobDescription)
    .replace("{{MISSING_SKILLS}}", () => missingSkills.join(", "))
    .replace("{{MATCHED_SKILLS}}", () => matchedSkills.join(", "));
  return generateGeminiJson(prompt, interviewQuestionsSchema);
}
