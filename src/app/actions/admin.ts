"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin-guard";
import { getSupabaseServer } from "@/lib/supabase-server";
import type {
  DbCategory,
  DbQuestion,
  DbReport,
  DbSubcategory,
  DbUploadBatch,
  DbUser,
} from "@/types/admin";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || `cat-${Date.now()}`
  );
}

export async function getAdminDashboardDataAction() {
  await requireAdmin();
  const supabase = getSupabaseServer();

  const [usersRes, catsRes, subsRes, questionsRes, batchesRes, reportsRes] =
    await Promise.all([
      supabase.from("users").select("*").order("created_at", { ascending: true }),
      supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("subcategories")
        .select("*")
        .order("year", { ascending: false })
        .order("sort_order", { ascending: true }),
      supabase
        .from("questions")
        .select("*")
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("upload_batches")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

  const users = (usersRes.data ?? []) as DbUser[];
  const categories = (catsRes.data ?? []) as DbCategory[];
  const subcategories = (subsRes.data ?? []) as DbSubcategory[];
  const questions = (questionsRes.data ?? []) as DbQuestion[];
  const rawBatches = (batchesRes.data ?? []) as DbUploadBatch[];
  const rawReports = (reportsRes.data ?? []) as DbReport[];

  const countByBatch = new Map<string, number>();
  for (const q of questions) {
    if (q.upload_batch_id) {
      countByBatch.set(
        q.upload_batch_id,
        (countByBatch.get(q.upload_batch_id) ?? 0) + 1
      );
    }
  }

  const batches: DbUploadBatch[] = rawBatches.map((b) => ({
    ...b,
    question_count: countByBatch.get(b.id) ?? 0,
  }));

  const userMap = new Map(users.map((u) => [u.id, u]));
  const questionMap = new Map(questions.map((q) => [q.id, q]));

  const reports: DbReport[] = rawReports.map((r) => ({
    ...r,
    reporter_username: userMap.get(r.user_id)?.username ?? "unknown",
    question: questionMap.get(r.question_id),
  }));

  return { users, categories, subcategories, questions, batches, reports };
}

// ---------------- USERS ----------------

const CreateUserSchema = z.object({
  username: z.string().trim().min(2, "Username must be at least 2 characters"),
  displayName: z.string().trim().min(1, "Display name is required"),
  role: z.enum(["user", "admin"]).default("user"),
  preferredLanguage: z.enum(["en", "te"]).default("te"),
});

export async function createUserAction(input: {
  username: string;
  displayName: string;
  role?: "user" | "admin";
  preferredLanguage?: "en" | "te";
}) {
  await requireAdmin();
  const parsed = CreateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const normalized = parsed.data.username.toLowerCase();
  const supabase = getSupabaseServer();

  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .ilike("username", normalized)
    .maybeSingle();

  if (existing) {
    return { ok: false, error: "Username already exists." };
  }

  const { error } = await supabase.from("users").insert({
    username: normalized,
    display_name: parsed.data.displayName,
    role: parsed.data.role,
    preferred_language: parsed.data.preferredLanguage,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function renameUserAction(
  userId: string,
  username: string,
  displayName: string
) {
  await requireAdmin();
  const normalized = username.trim().toLowerCase();
  const trimmedDisplay = displayName.trim();
  if (normalized.length < 2 || !trimmedDisplay) {
    return { ok: false, error: "Valid username and display name are required." };
  }

  const supabase = getSupabaseServer();
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .ilike("username", normalized)
    .neq("id", userId)
    .maybeSingle();

  if (existing) {
    return { ok: false, error: "Another user already has that username." };
  }

  const { error } = await supabase
    .from("users")
    .update({ username: normalized, display_name: trimmedDisplay })
    .eq("id", userId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resetUserProgressAction(userId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  await Promise.all([
    supabase.from("attempts").delete().eq("user_id", userId),
    supabase.from("resets").delete().eq("user_id", userId),
    supabase.from("streak_days").delete().eq("user_id", userId),
  ]);
  return { ok: true };
}

export async function deleteUserAction(userId: string) {
  const admin = await requireAdmin();
  if (admin.id === userId) {
    return { ok: false, error: "You cannot delete your own admin account." };
  }
  const supabase = getSupabaseServer();
  const { error } = await supabase.from("users").delete().eq("id", userId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ---------------- CATEGORIES & SUBCATEGORIES ----------------

export async function createCategoryAction(input: {
  nameTe: string;
  nameEn: string;
  year?: number;
}) {
  await requireAdmin();
  const nameTe = input.nameTe.trim();
  const nameEn = input.nameEn.trim();
  const year = input.year ?? 2026;

  if (!nameTe || !nameEn) {
    return { ok: false, error: "Both Telugu and English names are required." };
  }

  const supabase = getSupabaseServer();
  const { data: existingCats } = await supabase
    .from("categories")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (existingCats?.[0]?.sort_order ?? 0) + 1;
  const slug = `${slugify(nameEn)}-${Date.now().toString(36).slice(-4)}`;

  const { data: cat, error } = await supabase
    .from("categories")
    .insert({
      slug,
      name_te: nameTe,
      name_en: nameEn,
      sort_order: nextOrder,
    })
    .select("*")
    .single();

  if (error || !cat) {
    return { ok: false, error: error?.message ?? "Failed to create category." };
  }

  // Auto-create January to December for the chosen year
  const monthsPayload = MONTH_NAMES.map((name, idx) => ({
    category_id: cat.id,
    name,
    month: idx + 1,
    year,
    sort_order: idx + 1,
  }));

  const { error: subErr } = await supabase
    .from("subcategories")
    .insert(monthsPayload);

  if (subErr) {
    return { ok: false, error: subErr.message };
  }

  return { ok: true };
}

export async function renameCategoryAction(
  categoryId: string,
  nameTe: string,
  nameEn: string
) {
  await requireAdmin();
  if (!nameTe.trim() || !nameEn.trim()) {
    return { ok: false, error: "Both Telugu and English names are required." };
  }
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("categories")
    .update({ name_te: nameTe.trim(), name_en: nameEn.trim() })
    .eq("id", categoryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function moveCategoryOrderAction(
  categoryId: string,
  direction: "up" | "down"
) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { data: cats } = await supabase
    .from("categories")
    .select("id, sort_order")
    .order("sort_order", { ascending: true });

  if (!cats) return { ok: false, error: "Could not load categories." };
  const idx = cats.findIndex((c) => c.id === categoryId);
  const swapIdx = direction === "up" ? idx - 1 : idx + 1;
  if (idx === -1 || swapIdx < 0 || swapIdx >= cats.length) {
    return { ok: true };
  }

  const current = cats[idx];
  const target = cats[swapIdx];

  await Promise.all([
    supabase
      .from("categories")
      .update({ sort_order: target.sort_order })
      .eq("id", current.id),
    supabase
      .from("categories")
      .update({ sort_order: current.sort_order })
      .eq("id", target.id),
  ]);

  return { ok: true };
}

export async function deleteCategoryAction(categoryId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function createSubcategoryAction(input: {
  categoryId: string;
  name: string;
  year?: number | null;
  month?: number | null;
}) {
  await requireAdmin();
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Subcategory name is required." };

  const supabase = getSupabaseServer();
  const { data: existing } = await supabase
    .from("subcategories")
    .select("sort_order")
    .eq("category_id", input.categoryId)
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder = (existing?.[0]?.sort_order ?? 0) + 1;

  const { error } = await supabase.from("subcategories").insert({
    category_id: input.categoryId,
    name,
    year: input.year ?? 2026,
    month: input.month ?? null,
    sort_order: nextOrder,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function renameSubcategoryAction(
  subcategoryId: string,
  name: string
) {
  await requireAdmin();
  if (!name.trim()) return { ok: false, error: "Name is required." };
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("subcategories")
    .update({ name: name.trim() })
    .eq("id", subcategoryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteSubcategoryAction(subcategoryId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("subcategories")
    .delete()
    .eq("id", subcategoryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ---------------- QUESTIONS ----------------

const QuestionPayloadSchema = z.object({
  subcategoryId: z.string().uuid(),
  language: z.enum(["en", "te"]),
  text: z.string().trim().min(1),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  answer: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(1),
  sourceLine: z.string().trim().optional(),
  note: z.string().trim().optional(),
});

export async function createQuestionAction(
  input: z.infer<typeof QuestionPayloadSchema>
) {
  await requireAdmin();
  const parsed = QuestionPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "All question fields and options are required." };
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase.from("questions").insert({
    subcategory_id: parsed.data.subcategoryId,
    language: parsed.data.language,
    text: parsed.data.text,
    option_a: parsed.data.optionA,
    option_b: parsed.data.optionB,
    option_c: parsed.data.optionC,
    option_d: parsed.data.optionD,
    answer: parsed.data.answer,
    explanation: parsed.data.explanation,
    source_line: parsed.data.sourceLine || null,
    note: parsed.data.note || null,
  });

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateQuestionAction(
  questionId: string,
  input: z.infer<typeof QuestionPayloadSchema>
) {
  await requireAdmin();
  const parsed = QuestionPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "All question fields and options are required." };
  }

  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("questions")
    .update({
      subcategory_id: parsed.data.subcategoryId,
      language: parsed.data.language,
      text: parsed.data.text,
      option_a: parsed.data.optionA,
      option_b: parsed.data.optionB,
      option_c: parsed.data.optionC,
      option_d: parsed.data.optionD,
      answer: parsed.data.answer,
      explanation: parsed.data.explanation,
      source_line: parsed.data.sourceLine || null,
      note: parsed.data.note || null,
    })
    .eq("id", questionId);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteQuestionAction(questionId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("questions")
    .update({ is_deleted: true })
    .eq("id", questionId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function bulkDeleteQuestionsAction(questionIds: string[]) {
  await requireAdmin();
  if (questionIds.length === 0) return { ok: true };
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("questions")
    .update({ is_deleted: true })
    .in("id", questionIds);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function bulkMoveQuestionsAction(
  questionIds: string[],
  targetSubcategoryId: string
) {
  await requireAdmin();
  if (questionIds.length === 0) return { ok: true };
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("questions")
    .update({ subcategory_id: targetSubcategoryId })
    .in("id", questionIds)
    .eq("is_deleted", false);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ---------------- REPORTS ----------------

export async function resolveReportAction(reportId: string) {
  await requireAdmin();
  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("reports")
    .update({ status: "resolved" })
    .eq("id", reportId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
