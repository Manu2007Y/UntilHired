"use server";

import { z } from "zod";
import { CATEGORIES } from "@/data/categories";
import { getSessionUser, getSessionUserIdFromCookie } from "@/lib/session";
import {
  computeCurrentStreak,
  getIstDateString,
  getIstDayUtcBounds,
} from "@/lib/stats-server";
import { getSupabaseServer } from "@/lib/supabase-server";
import type { Language, LeaderboardEntry, OptionKey } from "@/types";
import type {
  AnsweredDetail,
  LastPractisedInfo,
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

export async function getHomeBundleAction(language: Language, year: number) {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const [
      catsRes,
      subsRes,
      qsRes,
      resetsRes,
      attemptsRes,
      usersRes,
      streakRes,
      openReportsRes,
    ] = await Promise.all([
      supabase
        .from("categories")
        .select("id, slug, name_te, name_en, sort_order")
        .order("sort_order", { ascending: true }),
      supabase
        .from("subcategories")
        .select("id, category_id, name, month, year, sort_order"),
      supabase
        .from("questions")
        .select("id, subcategory_id, language, answer")
        .eq("is_deleted", false),
      supabase
        .from("resets")
        .select("subcategory_id, reset_at")
        .eq("user_id", user.id)
        .eq("language", language)
        .order("reset_at", { ascending: false }),
      supabase
        .from("attempts")
        .select("user_id, question_id, chosen_option, created_at")
        .order("created_at", { ascending: true }),
      supabase.from("users").select("id, username, display_name"),
      supabase
        .from("streak_days")
        .select("user_id, streak_date")
        .eq("completed", true),
      user.role === "admin"
        ? supabase.from("reports").select("id").eq("status", "open")
        : Promise.resolve({ data: [] as { id: string }[] }),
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

    const latestResetMap = new Map<string, number>();
    for (const r of resetsRes.data ?? []) {
      if (!latestResetMap.has(r.subcategory_id)) {
        latestResetMap.set(r.subcategory_id, new Date(r.reset_at).getTime());
      }
    }

    // Single pass over attempts for:
    // 1) current user's attempt timestamps (for category progress)
    // 2) current user's latest attempt (for wrongCount)
    // 3) first attempt per (user, question) (for leaderboard)
    // 4) today's distinct questions for current user (IST)
    const answerMap = new Map<string, string>();
    for (const q of qsRes.data ?? []) {
      answerMap.set(q.id, q.answer);
    }

    const attemptTimesForUser = new Map<string, number[]>();
    const latestForUser = new Map<string, string>();
    const firstAttemptByUser = new Map<string, Map<string, string>>();
    const todayIst = getIstDateString();
    const { startIso, endIso } = getIstDayUtcBounds(todayIst);
    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();
    const todayDistinctForUser = new Set<string>();

    for (const a of attemptsRes.data ?? []) {
      const ts = new Date(a.created_at).getTime();
      if (a.user_id === user.id) {
        const arr = attemptTimesForUser.get(a.question_id);
        if (arr) arr.push(ts);
        else attemptTimesForUser.set(a.question_id, [ts]);

        latestForUser.set(a.question_id, a.chosen_option);
        if (ts >= startMs && ts < endMs) {
          todayDistinctForUser.add(a.question_id);
        }
      }

      if (!answerMap.has(a.question_id)) continue;

      let userMap = firstAttemptByUser.get(a.user_id);
      if (!userMap) {
        userMap = new Map<string, string>();
        firstAttemptByUser.set(a.user_id, userMap);
      }
      if (!userMap.has(a.question_id)) {
        userMap.set(a.question_id, a.chosen_option);
      }
    }

    const subsForYear = allSubs.filter(
      (s) => s.year === year || s.year === null
    );
    const subToCatMap = new Map(subsForYear.map((s) => [s.id, s.category_id]));
    const totalByCat = new Map<string, number>();
    const solvedByCat = new Map<string, number>();
    const totalBySub = new Map<string, number>();
    const solvedBySub = new Map<string, number>();
    let wrongCount = 0;

    for (const q of qsRes.data ?? []) {
      const latestChosen = latestForUser.get(q.id);
      if (latestChosen && latestChosen !== q.answer) {
        wrongCount += 1;
      }

      if (q.language !== language) continue;
      const catId = subToCatMap.get(q.subcategory_id);
      if (!catId) continue;

      totalByCat.set(catId, (totalByCat.get(catId) ?? 0) + 1);
      totalBySub.set(
        q.subcategory_id,
        (totalBySub.get(q.subcategory_id) ?? 0) + 1
      );
      const resetTs = latestResetMap.get(q.subcategory_id) ?? 0;
      const times = attemptTimesForUser.get(q.id) ?? [];
      if (times.some((t) => t > resetTs)) {
        solvedByCat.set(catId, (solvedByCat.get(catId) ?? 0) + 1);
        solvedBySub.set(
          q.subcategory_id,
          (solvedBySub.get(q.subcategory_id) ?? 0) + 1
        );
      }
    }

    const subcategoriesByCatId: Record<string, PublicSubcategory[]> = {};
    const sortedSubs = [...subsForYear].sort(
      (a, b) => a.sort_order - b.sort_order
    );
    for (const s of sortedSubs) {
      const dto: PublicSubcategory = {
        id: s.id,
        categoryId: s.category_id,
        name: s.name,
        month: s.month,
        year: s.year,
        sortOrder: s.sort_order,
        total: totalBySub.get(s.id) ?? 0,
        solved: solvedBySub.get(s.id) ?? 0,
      };
      if (!subcategoriesByCatId[s.category_id]) {
        subcategoriesByCatId[s.category_id] = [dto];
      } else {
        subcategoriesByCatId[s.category_id].push(dto);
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

    const streakDatesByUser = new Map<string, string[]>();
    for (const s of streakRes.data ?? []) {
      const arr = streakDatesByUser.get(s.user_id);
      if (arr) arr.push(s.streak_date);
      else streakDatesByUser.set(s.user_id, [s.streak_date]);
    }

    const leaderboard: LeaderboardEntry[] = (usersRes.data ?? []).map((u) => {
      const firstMap = firstAttemptByUser.get(u.id);
      const solved = firstMap ? firstMap.size : 0;
      let correctFirst = 0;
      if (firstMap) {
        for (const [qId, chosen] of firstMap.entries()) {
          if (answerMap.get(qId) === chosen) correctFirst += 1;
        }
      }
      const accuracy =
        solved > 0 ? Math.round((correctFirst / solved) * 100) : 0;
      const streak = computeCurrentStreak(streakDatesByUser.get(u.id) ?? []);

      return {
        userId: u.id,
        username: u.username,
        displayName: u.display_name,
        solved,
        accuracy,
        streak,
      };
    });

    leaderboard.sort((a, b) => {
      if (b.solved !== a.solved) return b.solved - a.solved;
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      return a.username.localeCompare(b.username);
    });

    const streakDays = computeCurrentStreak(
      streakDatesByUser.get(user.id) ?? []
    );

    // Find the most recently attempted question for this user in the current language & year
    const qSubAndLang = new Map(
      (qsRes.data ?? []).map((q) => [
        q.id,
        { subcategoryId: q.subcategory_id, language: q.language },
      ])
    );
    const catById = new Map((catsRes.data ?? []).map((c) => [c.id, c]));
    const subById = new Map(subsForYear.map((s) => [s.id, s]));

    let lastPractised: LastPractisedInfo | null = null;
    const attList = attemptsRes.data ?? [];
    for (let i = attList.length - 1; i >= 0; i -= 1) {
      const a = attList[i];
      if (a.user_id !== user.id) continue;
      const meta = qSubAndLang.get(a.question_id);
      if (!meta || meta.language !== language) continue;
      const sub = subById.get(meta.subcategoryId);
      if (!sub) continue;
      const cat = catById.get(sub.category_id);
      if (!cat) continue;
      const total = totalBySub.get(sub.id) ?? 0;
      if (total === 0) continue;
      lastPractised = {
        subcategoryId: sub.id,
        subcategoryLabel: sub.year ? `${sub.name} ${sub.year}` : sub.name,
        categoryNameEn: cat.name_en,
        solved: solvedBySub.get(sub.id) ?? 0,
        total,
      };
      break;
    }

    const openReportsCount = (openReportsRes.data ?? []).length;

    return {
      ok: true as const,
      years,
      categories,
      subcategoriesByCatId,
      lastPractised,
      openReportsCount,
      leaderboard,
      wrongCount,
      todayCount: todayDistinctForUser.size,
      streakDays,
    };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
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
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        categoryIdOrSlug
      );

    // Fetch category + subcategories + questions + resets + attempts in 1 parallel round-trip
    const catQuery = supabase
      .from("categories")
      .select("id, slug, name_te, name_en, sort_order");

    const [catRes, subsRes, qsRes, resetsRes, attemptsRes] = await Promise.all([
      isUuid
        ? catQuery.eq("id", categoryIdOrSlug).maybeSingle()
        : catQuery.eq("slug", categoryIdOrSlug).maybeSingle(),
      supabase
        .from("subcategories")
        .select("id, category_id, name, month, year, sort_order")
        .or(`year.eq.${year},year.is.null`)
        .order("sort_order", { ascending: true }),
      supabase
        .from("questions")
        .select("id, subcategory_id")
        .eq("language", language)
        .eq("is_deleted", false),
      supabase
        .from("resets")
        .select("subcategory_id, reset_at")
        .eq("user_id", userId)
        .eq("language", language)
        .order("reset_at", { ascending: false }),
      supabase
        .from("attempts")
        .select("question_id, created_at")
        .eq("user_id", userId),
    ]);

    const cat = catRes.data;
    if (catRes.error || !cat) {
      return { ok: false as const, error: "Category not found" };
    }
    if (subsRes.error) {
      return { ok: false as const, error: "Could not load months." };
    }

    const subs = (subsRes.data ?? []).filter((s) => s.category_id === cat.id);
    const subIdSet = new Set(subs.map((s) => s.id));

    const latestResetMap = new Map<string, number>();
    for (const r of resetsRes.data ?? []) {
      if (subIdSet.has(r.subcategory_id) && !latestResetMap.has(r.subcategory_id)) {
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
      if (!subIdSet.has(q.subcategory_id)) continue;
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

    const subcategories: PublicSubcategory[] = subs.map((s) => ({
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
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const [subRes, catsRes, qsRes, resetRes, reportsRes, bookmarksRes, attemptsRes] =
      await Promise.all([
        supabase
          .from("subcategories")
          .select("id, category_id, name, month, year")
          .eq("id", subcategoryId)
          .maybeSingle(),
        supabase.from("categories").select("id, slug, name_te, name_en"),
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
          .eq("user_id", userId)
          .eq("subcategory_id", subcategoryId)
          .eq("language", language)
          .order("reset_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("reports")
          .select("question_id")
          .eq("user_id", userId),
        supabase
          .from("bookmarks")
          .select("question_id")
          .eq("user_id", userId),
        supabase
          .from("attempts")
          .select("question_id, chosen_option, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: true }),
      ]);

    const sub = subRes.data;
    if (subRes.error || !sub) {
      return { ok: false as const, error: "Practice set not found" };
    }

    const cat =
      (catsRes.data ?? []).find((c) => c.id === sub.category_id) ?? null;

    const resetTs = resetRes.data?.reset_at
      ? new Date(resetRes.data.reset_at).getTime()
      : 0;

    const qList = qsRes.data ?? [];
    const qIdSet = new Set(qList.map((q) => q.id));

    const attemptsMap = new Map<string, OptionKey>();
    for (const a of attemptsRes.data ?? []) {
      if (!qIdSet.has(a.question_id)) continue;
      const ts = new Date(a.created_at).getTime();
      if (ts > resetTs && !attemptsMap.has(a.question_id)) {
        attemptsMap.set(a.question_id, a.chosen_option as OptionKey);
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
    const bookmarkedIds = (bookmarksRes.data ?? []).map((b) => b.question_id);

    return {
      ok: true as const,
      subcategory: sub,
      category: cat,
      questions,
      reportedIds,
      bookmarkedIds,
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
  | {
      ok: true;
      detail: AnsweredDetail;
      todayCount?: number;
      streakDays?: number;
    }
  | { ok: false; error: string }
> {
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false, error: "Please log in again." };

  const parsed = SubmitSchema.safeParse({ questionId, chosen });
  if (!parsed.success) return { ok: false, error: "Invalid answer." };

  try {
    const supabase = getSupabaseServer();
    const todayIst = getIstDateString();
    const { startIso, endIso } = getIstDayUtcBounds(todayIst);

    // Fast path: 1 single PostgreSQL RPC round-trip
    if (typeof supabase.rpc === "function") {
      const { data: rpcData, error: rpcErr } = await supabase.rpc(
        "submit_practice_answer",
        {
          p_user_id: userId,
          p_question_id: questionId,
          p_chosen: chosen,
          p_today_ist: todayIst,
          p_start_utc: startIso,
          p_end_utc: endIso,
        }
      );

      if (!rpcErr && rpcData && typeof rpcData === "object") {
        const r = rpcData as {
          ok?: boolean;
          error?: string;
          chosen?: OptionKey;
          isCorrect?: boolean;
          answer?: OptionKey;
          explanation?: string;
          sourceLine?: string | null;
          todayCount?: number;
        };
        if (!r.ok) {
          return { ok: false, error: r.error ?? "Not saved, tap to retry" };
        }
        return {
          ok: true,
          detail: {
            chosen: r.chosen!,
            isCorrect: Boolean(r.isCorrect),
            answer: r.answer!,
            explanation: r.explanation ?? "",
            sourceLine: r.sourceLine ?? null,
          },
          todayCount: r.todayCount,
        };
      }
    }

    // Fallback path (used in E2E mock or before RPC migration is run)
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Please log in again." };

    const [qRes, existingAttemptsRes, resetsRes, todayAttemptsRes] =
      await Promise.all([
        supabase
          .from("questions")
          .select("id, subcategory_id, language, answer, explanation, source_line")
          .eq("id", questionId)
          .eq("is_deleted", false)
          .maybeSingle(),
        supabase
          .from("attempts")
          .select("chosen_option, created_at")
          .eq("user_id", user.id)
          .eq("question_id", questionId)
          .order("created_at", { ascending: true }),
        supabase
          .from("resets")
          .select("subcategory_id, language, reset_at")
          .eq("user_id", user.id)
          .order("reset_at", { ascending: false }),
        supabase
          .from("attempts")
          .select("question_id")
          .eq("user_id", user.id)
          .gte("created_at", startIso)
          .lt("created_at", endIso),
      ]);

    const q = qRes.data;
    if (qRes.error || !q) {
      return { ok: false, error: "Not saved, tap to retry" };
    }

    const latestReset = (resetsRes.data ?? []).find(
      (r) => r.subcategory_id === q.subcategory_id && r.language === q.language
    );
    const resetTs = latestReset?.reset_at
      ? new Date(latestReset.reset_at).getTime()
      : 0;

    const existingAttempt = (existingAttemptsRes.data ?? []).find(
      (a) => new Date(a.created_at).getTime() > resetTs
    );

    if (existingAttempt) {
      const existingChosen = existingAttempt.chosen_option as OptionKey;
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

    const distinctToday = new Set(
      (todayAttemptsRes.data ?? []).map((a) => a.question_id)
    );
    distinctToday.add(q.id);

    let streakDays: number | undefined;
    if (distinctToday.size >= 10) {
      await supabase
        .from("streak_days")
        .upsert(
          { user_id: user.id, streak_date: todayIst, completed: true },
          { onConflict: "user_id,streak_date" }
        );
      const { data: streakRows } = await supabase
        .from("streak_days")
        .select("streak_date")
        .eq("user_id", user.id)
        .eq("completed", true);
      streakDays = computeCurrentStreak(
        (streakRows ?? []).map((s) => s.streak_date)
      );
    }

    return {
      ok: true,
      detail: {
        chosen,
        isCorrect: chosen === q.answer,
        answer: q.answer as OptionKey,
        explanation: q.explanation,
        sourceLine: q.source_line,
      },
      todayCount: distinctToday.size,
      streakDays,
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

export async function toggleBookmarkAction(
  questionId: string,
  bookmarked: boolean
): Promise<{ ok: boolean; error?: string }> {
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false, error: "Please log in again." };

  try {
    const supabase = getSupabaseServer();
    if (bookmarked) {
      const { error } = await supabase
        .from("bookmarks")
        .upsert(
          { user_id: userId, question_id: questionId },
          { onConflict: "user_id,question_id" }
        );
      if (error) return { ok: false, error: "Could not save bookmark." };
    } else {
      const { error } = await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", userId)
        .eq("question_id", questionId);
      if (error) return { ok: false, error: "Could not remove bookmark." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not update bookmark." };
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
