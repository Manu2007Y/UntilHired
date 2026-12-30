"use server";

import { requireAdmin } from "@/lib/admin-guard";
import { getSupabaseServer } from "@/lib/supabase-server";
import {
  buildDuplicateKey,
  detectLanguageMismatch,
  parseUploadJsonFile,
} from "@/lib/upload-parser";
import type { Language } from "@/types";
import type {
  DbSubcategory,
  UploadPreviewResult,
  UploadPreviewRow,
  ValidUploadItem,
} from "@/types/admin";

export async function previewUploadAction(input: {
  categoryId: string;
  language: Language;
  targetSubcategoryId?: string;
  files: { name: string; content: string }[];
}): Promise<UploadPreviewResult> {
  await requireAdmin();

  const supabase = getSupabaseServer();
  const [{ data: subs }, { data: existingQuestions }] = await Promise.all([
    supabase
      .from("subcategories")
      .select("*")
      .eq("category_id", input.categoryId),
    supabase
      .from("questions")
      .select("subcategory_id, language, text, option_a, option_b, option_c, option_d")
      .eq("language", input.language)
      .eq("is_deleted", false),
  ]);

  const subcategories = (subs ?? []) as DbSubcategory[];
  const existingKeys = new Set(
    (existingQuestions ?? []).map((q) =>
      buildDuplicateKey({
        subcategoryId: q.subcategory_id,
        language: q.language as Language,
        text: q.text,
        optionA: q.option_a,
        optionB: q.option_b,
        optionC: q.option_c,
        optionD: q.option_d,
      })
    )
  );

  const errors: string[] = [];
  const languageWarnings: string[] = [];
  const validItems: ValidUploadItem[] = [];
  const rowStats = new Map<string, UploadPreviewRow>();

  const ensureRow = (subId: string, label: string): UploadPreviewRow => {
    const existing = rowStats.get(subId);
    if (existing) return existing;
    const created: UploadPreviewRow = {
      subcategoryId: subId,
      label,
      newCount: 0,
      duplicateCount: 0,
      errorCount: 0,
    };
    rowStats.set(subId, created);
    return created;
  };

  for (const file of input.files) {
    const parsedFile = parseUploadJsonFile(file.name, file.content);
    if (!parsedFile.ok) {
      errors.push(parsedFile.fileError ?? `${file.name}: Invalid file.`);
      continue;
    }

    for (const item of parsedFile.items) {
      if (item.error || !item.data) {
        errors.push(item.error ?? `${file.name} #${item.index}: Invalid item`);
        continue;
      }

      const q = item.data;
      let targetSub: DbSubcategory | undefined;

      if (input.targetSubcategoryId) {
        targetSub = subcategories.find(
          (s) => s.id === input.targetSubcategoryId
        );
      } else {
        if (!q.month || !q.year) {
          errors.push(
            `${file.name} #${item.index}: Missing "month" or "year" for month sorting.`
          );
          continue;
        }
        targetSub = subcategories.find(
          (s) => s.month === q.month && s.year === q.year
        );
        if (!targetSub) {
          // Removed or missing month is reported as an error, never recreated silently
          const errLabel = `Month ${q.month}/${q.year}`;
          const row = ensureRow(`missing-${q.year}-${q.month}`, errLabel);
          row.errorCount += 1;
          errors.push(
            `${file.name} #${item.index}: Month ${q.month}/${q.year} does not exist in this category (removed or not created).`
          );
          continue;
        }
      }

      if (!targetSub) {
        errors.push(
          `${file.name} #${item.index}: Target subcategory not found.`
        );
        continue;
      }

      const label = targetSub.year
        ? `${targetSub.name} ${targetSub.year}`
        : targetSub.name;
      const row = ensureRow(targetSub.id, label);

      // Script mismatch warning (warn, do not block)
      if (
        languageWarnings.length < 5 &&
        detectLanguageMismatch(q.question, input.language)
      ) {
        languageWarnings.push(
          `${file.name} #${item.index}: Text script does not look like ${
            input.language === "te" ? "Telugu" : "English"
          }.`
        );
      }

      const dupKey = buildDuplicateKey({
        subcategoryId: targetSub.id,
        language: input.language,
        text: q.question,
        optionA: q.options.A,
        optionB: q.options.B,
        optionC: q.options.C,
        optionD: q.options.D,
      });

      if (existingKeys.has(dupKey)) {
        row.duplicateCount += 1;
        continue;
      }

      existingKeys.add(dupKey);
      row.newCount += 1;
      validItems.push({
        subcategoryId: targetSub.id,
        language: input.language,
        text: q.question,
        option_a: q.options.A,
        option_b: q.options.B,
        option_c: q.options.C,
        option_d: q.options.D,
        answer: q.answer,
        explanation: q.explanation,
        source_line: q.source_line ?? null,
        source_page: q.source_page ?? null,
        note: q.note ?? null,
      });
    }
  }

  const rows = Array.from(rowStats.values());
  return {
    ok: true,
    rows,
    validItems,
    errors,
    languageWarnings,
    totalNew: validItems.length,
    totalDuplicates: rows.reduce((acc, r) => acc + r.duplicateCount, 0),
    totalErrors: errors.length,
  };
}

export async function publishUploadAction(input: {
  categoryId: string;
  language: Language;
  fileNames: string[];
  items: ValidUploadItem[];
}) {
  await requireAdmin();
  if (input.items.length === 0) {
    return { ok: false, error: "No new valid questions to publish." };
  }

  const supabase = getSupabaseServer();
  const { data: batch, error: batchError } = await supabase
    .from("upload_batches")
    .insert({
      category_id: input.categoryId,
      language: input.language,
      file_names: input.fileNames,
    })
    .select("*")
    .single();

  if (batchError || !batch) {
    return {
      ok: false,
      error: batchError?.message ?? "Failed to create upload batch.",
    };
  }

  // Insert in chunks of 100 to stay within Vercel limits
  const chunkSize = 100;
  for (let i = 0; i < input.items.length; i += chunkSize) {
    const chunk = input.items.slice(i, i + chunkSize).map((item) => ({
      subcategory_id: item.subcategoryId,
      language: item.language,
      text: item.text,
      option_a: item.option_a,
      option_b: item.option_b,
      option_c: item.option_c,
      option_d: item.option_d,
      answer: item.answer,
      explanation: item.explanation,
      source_line: item.source_line,
      source_page: item.source_page,
      note: item.note,
      upload_batch_id: batch.id,
    }));

    const { error: insertErr } = await supabase.from("questions").insert(chunk);
    if (insertErr) {
      return { ok: false, error: insertErr.message };
    }
  }

  return { ok: true, insertedCount: input.items.length };
}

export async function moveUploadBatchAction(
  batchId: string,
  targetSubcategoryId: string
) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("questions")
    .update({ subcategory_id: targetSubcategoryId })
    .eq("upload_batch_id", batchId)
    .eq("is_deleted", false);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteUploadBatchAction(batchId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  await supabase
    .from("questions")
    .update({ is_deleted: true })
    .eq("upload_batch_id", batchId);
  await supabase.from("upload_batches").delete().eq("id", batchId);
  return { ok: true };
}
