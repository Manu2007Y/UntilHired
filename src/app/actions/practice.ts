"use server";

import { z } from "zod";
import { CATEGORIES } from "@/data/categories";
import { getSessionUser } from "@/lib/session";
import { recordStreakDayIfEligible } from "@/lib/stats-server";
import { getSupabaseServer } from "@/lib/supabase-server";
import type { Language, OptionKey } from "@/types";
import type {
  AnsweredDetail,
  PracticeQuestionDTO,
  PublicCategory,
  PublicSubcategory,
} from "@/types/practice";

function getCategoryVisual(slug: string, sortOrder: number) {
  const bySlug = CATEGORIES.find((c) => c.id === slug);
  if (bySlug) return { iconName: bySlug.iconName, theme: bySlug.theme };
  const byIdx = CATEGORIES[(sortOrder - 1) % CATEGORIES.length] ?? CATEGORIES[0];
  return { iconName: byIdx.iconName, theme: byIdx.theme };
}

export async function getHomeDataAction(language: Language, year: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const [catsRes, subsRes, qsRes, resetsRes, attemptsRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, slug, name_te, name_en, sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("subcategories")
        .select("id, category_id, name, month, year, sort_order"),
      supabase
        .from("questions")
        .select("id, subcategory_id")
        .eq("language", language)
        .eq("is_deleted", false),
      supabase
        .from("resets")
        .select("subcategory_id, reset_at")
        .eq("user_id", user.id)
        .eq("language", language)
        .order("reset_at", { ascending: false }),
      supabase
        .from("attempts")
        .select("question_id, created_at")
        .eq("user_id", user.id),
    ]);

    if (catsRes.error || subsRes.error || qsRes.error) {
      return {
        ok: false as const,
        error: "Database is unreachable. Tap to retry.",
      };
    }

    const allSubs = subsRes.data ?? [];
    const yearsSet = new Set<number>([2026]);
    for (const s of allSubs) {
      if (typeof s.year === "number") yearsSet.add(s.year);
    }
    const years = Array.from(yearsSet).sort((a, b) => b - a);

    // Latest reset timestamp per subcategory
    const latestResetMap = new Map<string, number>();
    for (const r of resetsRes.data ?? []) {
      if (!latestResetMap.has(r.subcategory_id)) {
        latestResetMap.set(r.subcategory_id, new Date(r.reset_at).getTime());
      }
    }

    // Attempt timestamps per question
    const attemptTimesMap = new Map<string, number[]>();
    for (const a of attemptsRes.data ?? []) {
      const ts = new Date(a.created_at).getTime();
      const arr = attemptTimesMap.get(a.question_id);
      if (arr) arr.push(ts);
      else attemptTimesMap.set(a.question_id, [ts]);
    }

    // Filter subcategories for selected year
    const subsForYear = allSubs.filter(
      (s) => s.year === year || s.year === null
    );
    const subToCatMap = new Map(subsForYear.map((s) => [s.id, s.category_id]));

    const totalByCat = new Map<string, number>();
    const solvedByCat = new Map<string, number>();

    for (const q of qsRes.data ?? []) {
      const catId = subToCatMap.get(q.subcategory_id);
      if (!catId) continue;

      totalByCat.set(catId, (totalByCat.get(catId) ?? 0) + 1);

      const resetTs = latestResetMap.get(q.subcategory_id) ?? 0;
      const times = attemptTimesMap.get(q.id) ?? [];
      const hasActiveAttempt = times.some((t) => t > resetTs);
      if (hasActiveAttempt) {
        solvedByCat.set(catId, (solvedByCat.get(catId) ?? 0) + 1);
      }
    }

    const categories: PublicCategory[] = (catsRes.data ?? []).map((c) => {
      const visual = getCategoryVisual(c.slug, c.sort_order);
      return {
        id: c.id,
        slug: c.slug,
        nameTe: c.name_te,
        nameEn: c.name_en,
        sortOrder: c.sort_order,
        iconName: visual.iconName,
        theme: visual.theme,
        total: totalByCat.get(c.id) ?? 0,
        solved: solvedByCat.get(c.id) ?? 0,
      };
    });

    return { ok: true as const, years, categories };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

export async function getCategoryMonthsAction(
  year: number,
  categoryIdOrSlug: string,
  language: Language
) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        categoryIdOrSlug
      );

    const catQuery = supabase
      .from("categories")
      .select("id, slug, name_te, name_en, sort_order");
    const { data: cat, error: catErr } = isUuid
      ? await catQuery.eq("id", categoryIdOrSlug).maybeSingle()
      : await catQuery.eq("slug", categoryIdOrSlug).maybeSingle();

    if (catErr || !cat) {
      return { ok: false as const, error: "Category not found" };
    }

    const { data: subs, error: subErr } = await supabase
      .from("subcategories")
      .select("id, category_id, name, month, year, sort_order")
      .eq("category_id", cat.id)
      .or(`year.eq.${year},year.is.null`)
      .order("sort_order", { ascending: true });

    if (subErr) {
      return { ok: false as const, error: "Could not load months." };
    }

    const subIds = (subs ?? []).map((s) => s.id);
    const [qsRes, resetsRes, attemptsRes] =
      subIds.length > 0
        ? await Promise.all([
            supabase
              .from("questions")
              .select("id, subcategory_id")
              .in("subcategory_id", subIds)
              .eq("language", language)
              .eq("is_deleted", false),
            supabase
              .from("resets")
              .select("subcategory_id, reset_at")
              .eq("user_id", user.id)
              .eq("language", language)
              .in("subcategory_id", subIds)
              .order("reset_at", { ascending: false }),
            supabase
              .from("attempts")
              .select("question_id, created_at")
              .eq("user_id", user.id),
          ])
        : [{ data: [] }, { data: [] }, { data: [] }];

    const latestResetMap = new Map<string, number>();
    for (const r of resetsRes.data ?? []) {
      if (!latestResetMap.has(r.subcategory_id)) {
        latestResetMap.set(r.subcategory_id, new Date(r.reset_at).getTime());
      }
    }

    const attemptTimesMap = new Map<string, number[]>();
    for (const a of attemptsRes.data ?? []) {
      const ts = new Date(a.created_at).getTime();
      const arr = attemptTimesMap.get(a.question_id);
      if (arr) arr.push(ts);
      else attemptTimesMap.set(a.question_id, [ts]);
    }

    const totalBySub = new Map<string, number>();
    const solvedBySub = new Map<string, number>();

    for (const q of qsRes.data ?? []) {
      totalBySub.set(q.subcategory_id, (totalBySub.get(q.subcategory_id) ?? 0) + 1);
      const resetTs = latestResetMap.get(q.subcategory_id) ?? 0;
      const times = attemptTimesMap.get(q.id) ?? [];
      if (times.some((t) => t > resetTs)) {
        solvedBySub.set(
          q.subcategory_id,
          (solvedBySub.get(q.subcategory_id) ?? 0) + 1
        );
      }
    }

    const visual = getCategoryVisual(cat.slug, cat.sort_order);
    const category: PublicCategory = {
      id: cat.id,
      slug: cat.slug,
      nameTe: cat.name_te,
      nameEn: cat.name_en,
      sortOrder: cat.sort_order,
      iconName: visual.iconName,
      theme: visual.theme,
      total: 0,
      solved: 0,
    };

    const subcategories: PublicSubcategory[] = (subs ?? []).map((s) => ({
      id: s.id,
      categoryId: s.category_id,
      name: s.name,
      month: s.month,
      year: s.year,
      sortOrder: s.sort_order,
      total: totalBySub.get(s.id) ?? 0,
      solved: solvedBySub.get(s.id) ?? 0,
    }));

    return { ok: true as const, category, subcategories };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

export async function getPracticeSetAction(
  subcategoryId: string,
  language: Language
) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const { data: sub, error: subErr } = await supabase
      .from("subcategories")
      .select("id, category_id, name, month, year")
      .eq("id", subcategoryId)
      .maybeSingle();

    if (subErr || !sub) {
      return { ok: false as const, error: "Practice set not found" };
    }

    const [catRes, qsRes, resetRes, reportsRes] = await Promise.all([
      supabase
        .from("categories")
        .select("id, slug, name_te, name_en")
        .eq("id", sub.category_id)
        .single(),
      supabase
        .from("questions")
        .select(
          "id, subcategory_id, language, text, option_a, option_b, option_c, option_d, answer, explanation, source_line"
        )
        .eq("subcategory_id", subcategoryId)
        .eq("language", language)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      supabase
        .from("resets")
        .select("reset_at")
        .eq("user_id", user.id)
        .eq("subcategory_id", subcategoryId)
        .eq("language", language)
        .order("reset_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("reports")
        .select("question_id")
        .eq("user_id", user.id),
    ]);

    const resetTs = resetRes.data?.reset_at
      ? new Date(resetRes.data.reset_at).getTime()
      : 0;

    const qList = qsRes.data ?? [];
    const qIds = qList.map((q) => q.id);

    const attemptsMap = new Map<string, OptionKey>();
    if (qIds.length > 0) {
      const { data: attemptsData } = await supabase
        .from("attempts")
        .select("question_id, chosen_option, created_at")
        .eq("user_id", user.id)
        .in("question_id", qIds)
        .order("created_at", { ascending: true });

      for (const a of attemptsData ?? []) {
        const ts = new Date(a.created_at).getTime();
        if (ts > resetTs && !attemptsMap.has(a.question_id)) {
          attemptsMap.set(a.question_id, a.chosen_option as OptionKey);
        }
      }
    }

    // Never include answer/explanation/source_line if unanswered!
    const questions: PracticeQuestionDTO[] = qList.map((q) => {
      const chosen = attemptsMap.get(q.id);
      const base: PracticeQuestionDTO = {
        id: q.id,
        subcategoryId: q.subcategory_id,
        language: q.language as Language,
        text: q.text,
        options: {
          A: q.option_a,
          B: q.option_b,
          C: q.option_c,
          D: q.option_d,
        },
      };

      if (chosen) {
        base.answered = {
          chosen,
          isCorrect: chosen === q.answer,
          answer: q.answer as OptionKey,
          explanation: q.explanation,
          sourceLine: q.source_line,
        };
      }

      return base;
    });

    const reportedIds = (reportsRes.data ?? []).map((r) => r.question_id);

    return {
      ok: true as const,
      subcategory: sub,
      category: catRes.data,
      questions,
      reportedIds,
    };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

const SubmitSchema = z.object({
  questionId: z.string().uuid(),
  chosen: z.enum(["A", "B", "C", "D"]),
});

export async function submitAnswerAction(
  questionId: string,
  chosen: OptionKey
): Promise<
  | { ok: true; detail: AnsweredDetail }
  | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please log in again." };

  const parsed = SubmitSchema.safeParse({ questionId, chosen });
  if (!parsed.success) return { ok: false, error: "Invalid answer." };

  try {
    const supabase = getSupabaseServer();
    const { data: q, error: qErr } = await supabase
      .from("questions")
      .select("id, subcategory_id, language, answer, explanation, source_line")
      .eq("id", questionId)
      .eq("is_deleted", false)
      .maybeSingle();

    if (qErr || !q) {
      return { ok: false, error: "Not saved, tap to retry" };
    }

    const { data: latestReset } = await supabase
      .from("resets")
      .select("reset_at")
      .eq("user_id", user.id)
      .eq("subcategory_id", q.subcategory_id)
      .eq("language", q.language)
      .order("reset_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Check if an attempt already exists newer than latest reset (double-tap / retry safe)
    let existingQuery = supabase
      .from("attempts")
      .select("chosen_option")
      .eq("user_id", user.id)
      .eq("question_id", q.id)
      .order("created_at", { ascending: true })
      .limit(1);

    if (latestReset?.reset_at) {
      existingQuery = existingQuery.gt("created_at", latestReset.reset_at);
    }

    const { data: existingAttempts } = await existingQuery;
    const existingChosen = existingAttempts?.[0]?.chosen_option as
      | OptionKey
      | undefined;

    if (existingChosen) {
      return {
        ok: true,
        detail: {
          chosen: existingChosen,
          isCorrect: existingChosen === q.answer,
          answer: q.answer as OptionKey,
          explanation: q.explanation,
          sourceLine: q.source_line,
        },
      };
    }

    const { error: insertErr } = await supabase.from("attempts").insert({
      user_id: user.id,
      question_id: q.id,
      chosen_option: chosen,
    });

    if (insertErr) {
      return { ok: false, error: "Not saved, tap to retry" };
    }

    await recordStreakDayIfEligible(user.id);

    return {
      ok: true,
      detail: {
        chosen,
        isCorrect: chosen === q.answer,
        answer: q.answer as OptionKey,
        explanation: q.explanation,
        sourceLine: q.source_line,
      },
    };
  } catch {
    return { ok: false, error: "Not saved, tap to retry" };
  }
}

export async function resetPracticeSetAction(
  subcategoryId: string,
  language: Language
): Promise<{ ok: boolean; error?: string }> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please log in again." };

  try {
    const supabase = getSupabaseServer();
    const { error } = await supabase.from("resets").insert({
      user_id: user.id,
      subcategory_id: subcategoryId,
      language,
    });
    if (error) return { ok: false, error: "Could not reset. Try again." };
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reset. Try again." };
  }
}

export async function reportQuestionAction(
  questionId: string,
  note: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please log in again." };

  try {
    const supabase = getSupabaseServer();
    const { error } = await supabase.from("reports").insert({
      user_id: user.id,
      question_id: questionId,
      note: note.trim() || null,
      status: "open",
    });
    if (error) return { ok: false, error: "Could not send report." };
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not send report." };
  }
}
