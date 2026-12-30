import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildDuplicateKey,
  detectLanguageMismatch,
  parseUploadJsonFile,
} from "@/lib/upload-parser";

const mockRequireAdmin = vi.fn();
vi.mock("@/lib/admin-guard", () => ({
  requireAdmin: () => mockRequireAdmin(),
}));

let mockSubcategories: unknown[] = [];
let mockExistingQuestions: unknown[] = [];

vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServer: () => ({
    from: (table: string) => {
      if (table === "subcategories") {
        return {
          select: () => ({
            eq: () => Promise.resolve({ data: mockSubcategories, error: null }),
          }),
        };
      }
      if (table === "questions") {
        return {
          select: () => ({
            eq: () => ({
              eq: () =>
                Promise.resolve({ data: mockExistingQuestions, error: null }),
            }),
          }),
        };
      }
      return {};
    },
  }),
}));

import { previewUploadAction } from "@/app/actions/admin-upload";

describe("JSON upload validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdmin.mockResolvedValue({
      id: "admin-1",
      username: "admin",
      displayName: "Admin",
      role: "admin",
    });
    mockSubcategories = [
      {
        id: "sub-jan",
        category_id: "cat-1",
        name: "January",
        month: 1,
        year: 2026,
        sort_order: 1,
      },
      {
        id: "sub-mar",
        category_id: "cat-1",
        name: "March",
        month: 3,
        year: 2026,
        sort_order: 3,
      },
    ];
    mockExistingQuestions = [];
  });

  it("rejects invalid JSON syntax and missing questions array", () => {
    const broken = parseUploadJsonFile("broken.json", "{not valid");
    expect(broken.ok).toBe(false);
    expect(broken.fileError).toContain("Invalid JSON syntax");

    const noArr = parseUploadJsonFile("obj.json", JSON.stringify({ items: [] }));
    expect(noArr.ok).toBe(false);
    expect(noArr.fileError).toContain('"questions" array');
  });

  it("reports missing required fields and ignores fact_numbers", () => {
    const raw = JSON.stringify({
      questions: [
        {
          month: 1,
          year: 2026,
          question: "   ",
          options: { A: "1", B: "2", C: "", D: "4" },
          answer: "E",
        },
        {
          month: 1,
          year: 2026,
          question: "Valid question?",
          options: { A: "Opt A", B: "Opt B", C: "Opt C", D: "Opt D" },
          answer: "B",
          explanation: "Because B is right.",
          fact_numbers: [1, 2, 3],
        },
      ],
    });

    const parsed = parseUploadJsonFile("test.json", raw);
    expect(parsed.ok).toBe(true);
    expect(parsed.items[0].error).toContain("Question text is required");
    expect(parsed.items[0].error).toContain("Option C is required");
    expect(parsed.items[0].error).toContain("explanation");
    expect(parsed.items[1].error).toBeUndefined();
    expect(parsed.items[1].data?.question).toBe("Valid question?");
  });

  it("detects duplicates with trimmed spaces against DB and within the same upload", async () => {
    mockExistingQuestions = [
      {
        subcategory_id: "sub-jan",
        language: "en",
        text: "Existing Q?",
        option_a: "A1",
        option_b: "B1",
        option_c: "C1",
        option_d: "D1",
      },
    ];

    const key1 = buildDuplicateKey({
      subcategoryId: "sub-jan",
      language: "en",
      text: "  Existing Q? ",
      optionA: "A1 ",
      optionB: " B1",
      optionC: "C1",
      optionD: "D1",
    });
    const key2 = buildDuplicateKey({
      subcategoryId: "sub-jan",
      language: "en",
      text: "Existing Q?",
      optionA: "A1",
      optionB: "B1",
      optionC: "C1",
      optionD: "D1",
    });
    expect(key1).toBe(key2);

    const fileContent = JSON.stringify({
      questions: [
        {
          month: 1,
          year: 2026,
          question: "  Existing Q? ",
          options: { A: "A1", B: "B1", C: "C1", D: "D1" },
          answer: "A",
          explanation: "Exp",
        },
        {
          month: 1,
          year: 2026,
          question: "Brand new Q?",
          options: { A: "A2", B: "B2", C: "C2", D: "D2" },
          answer: "B",
          explanation: "Exp 2",
        },
        {
          month: 1,
          year: 2026,
          question: "Brand new Q?  ",
          options: { A: "A2 ", B: "B2", C: "C2", D: "D2" },
          answer: "B",
          explanation: "Duplicate inside same file",
        },
      ],
    });

    const preview = await previewUploadAction({
      categoryId: "cat-1",
      language: "en",
      files: [{ name: "jan.json", content: fileContent }],
    });

    expect(preview.ok).toBe(true);
    expect(preview.totalNew).toBe(1);
    expect(preview.totalDuplicates).toBe(2);
    expect(preview.totalErrors).toBe(0);
  });

  it("sorts mixed-month questions and reports removed/missing months as errors", async () => {
    const mixedContent = JSON.stringify({
      questions: [
        {
          month: 1,
          year: 2026,
          question: "January question",
          options: { A: "1", B: "2", C: "3", D: "4" },
          answer: "A",
          explanation: "Jan exp",
        },
        {
          month: 3,
          year: 2026,
          question: "March question",
          options: { A: "1", B: "2", C: "3", D: "4" },
          answer: "C",
          explanation: "Mar exp",
        },
        {
          month: 2,
          year: 2026,
          question: "February missing month",
          options: { A: "1", B: "2", C: "3", D: "4" },
          answer: "B",
          explanation: "Feb exp",
        },
      ],
    });

    const preview = await previewUploadAction({
      categoryId: "cat-1",
      language: "en",
      files: [{ name: "mixed.json", content: mixedContent }],
    });

    expect(preview.totalNew).toBe(2);
    expect(preview.totalErrors).toBe(1);
    expect(preview.validItems.map((v) => v.subcategoryId)).toEqual([
      "sub-jan",
      "sub-mar",
    ]);
    expect(preview.errors[0]).toContain("Month 2/2026 does not exist");
  });

  it("warns on language script mismatch without blocking valid questions", async () => {
    expect(detectLanguageMismatch("English text", "te")).toBe(true);
    expect(detectLanguageMismatch("తెలంగాణ పథకం", "te")).toBe(false);
    expect(detectLanguageMismatch("తెలంగాణ పథకం", "en")).toBe(true);
    expect(detectLanguageMismatch("English text", "en")).toBe(false);

    const fileContent = JSON.stringify({
      questions: [
        {
          month: 1,
          year: 2026,
          question: "This is English text uploaded to Telugu",
          options: { A: "1", B: "2", C: "3", D: "4" },
          answer: "A",
          explanation: "Exp",
        },
      ],
    });

    const preview = await previewUploadAction({
      categoryId: "cat-1",
      language: "te",
      files: [{ name: "mismatch.json", content: fileContent }],
    });

    expect(preview.ok).toBe(true);
    expect(preview.totalNew).toBe(1);
    expect(preview.languageWarnings.length).toBe(1);
    expect(preview.languageWarnings[0]).toContain("does not look like Telugu");
  });

  it("handles empty questions array, invalid month range, and non-month targetSubcategoryId", async () => {
    const emptyParsed = parseUploadJsonFile(
      "empty.json",
      JSON.stringify({ questions: [] })
    );
    expect(emptyParsed.ok).toBe(true);
    expect(emptyParsed.items).toHaveLength(0);

    const badMonth = parseUploadJsonFile(
      "badmonth.json",
      JSON.stringify({
        questions: [
          {
            month: 13,
            year: 2026,
            question: "Q?",
            options: { A: "1", B: "2", C: "3", D: "4" },
            answer: "A",
            explanation: "Exp",
          },
        ],
      })
    );
    expect(badMonth.items[0].error).toContain("month");

    // Non-month targetSubcategoryId allows omitting month & year
    mockSubcategories.push({
      id: "sub-special",
      category_id: "cat-1",
      name: "Budget Special",
      month: null,
      year: null,
      sort_order: 99,
    });
    const preview = await previewUploadAction({
      categoryId: "cat-1",
      language: "en",
      targetSubcategoryId: "sub-special",
      files: [
        {
          name: "special.json",
          content: JSON.stringify({
            questions: [
              {
                question: "Special Q?",
                options: { A: "1", B: "2", C: "3", D: "4" },
                answer: "D",
                explanation: "Exp",
              },
            ],
          }),
        },
      ],
    });
    expect(preview.ok).toBe(true);
    expect(preview.totalNew).toBe(1);
    expect(preview.validItems[0].subcategoryId).toBe("sub-special");
  });
});
