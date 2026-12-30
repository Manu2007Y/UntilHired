import { z } from "zod";
import type { Language, OptionKey } from "@/types";

const RawQuestionSchema = z.object({
  month: z.number().int().min(1).max(12).optional(),
  year: z.number().int().min(2000).max(2100).optional(),
  question: z.string().trim().min(1, "Question text is required"),
  options: z.object({
    A: z.string().trim().min(1, "Option A is required"),
    B: z.string().trim().min(1, "Option B is required"),
    C: z.string().trim().min(1, "Option C is required"),
    D: z.string().trim().min(1, "Option D is required"),
  }),
  answer: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(1, "Explanation is required"),
  source_line: z.string().trim().optional(),
  source_page: z.number().int().optional(),
  note: z.string().trim().optional(),
  // fact_numbers is intentionally ignored if present
});

export type ValidatedUploadQuestion = {
  month?: number;
  year?: number;
  question: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string;
  source_line?: string;
  source_page?: number;
  note?: string;
};

export function hasTeluguScript(text: string): boolean {
  return /[\u0C00-\u0C7F]/.test(text);
}

export function detectLanguageMismatch(
  text: string,
  expectedLanguage: Language
): boolean {
  const hasTelugu = hasTeluguScript(text);
  if (expectedLanguage === "te" && !hasTelugu) return true;
  if (expectedLanguage === "en" && hasTelugu) return true;
  return false;
}

export function buildDuplicateKey(params: {
  subcategoryId: string;
  language: Language;
  text: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
}): string {
  return [
    params.subcategoryId,
    params.language,
    params.text.trim(),
    params.optionA.trim(),
    params.optionB.trim(),
    params.optionC.trim(),
    params.optionD.trim(),
  ].join("||");
}

export function parseUploadJsonFile(
  fileName: string,
  rawJsonText: string
): {
  ok: boolean;
  fileError?: string;
  items: { index: number; data?: ValidatedUploadQuestion; error?: string }[];
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    return {
      ok: false,
      fileError: `${fileName}: Invalid JSON syntax.`,
      items: [],
    };
  }

  if (
    !parsedJson ||
    typeof parsedJson !== "object" ||
    !("questions" in parsedJson) ||
    !Array.isArray((parsedJson as { questions: unknown }).questions)
  ) {
    return {
      ok: false,
      fileError: `${fileName}: JSON must be an object with a "questions" array.`,
      items: [],
    };
  }

  const rawList = (parsedJson as { questions: unknown[] }).questions;
  const items = rawList.map((rawItem, idx) => {
    const res = RawQuestionSchema.safeParse(rawItem);
    if (!res.success) {
      const msg = res.error.issues
        .map((i) => `${i.path.join(".") || "item"}: ${i.message}`)
        .join("; ");
      return { index: idx + 1, error: `${fileName} #${idx + 1}: ${msg}` };
    }
    return { index: idx + 1, data: res.data };
  });

  return { ok: true, items };
}
