"use server";

import { CATEGORIES } from "@/data/categories";
import { getSessionUser, getSessionUserIdFromCookie } from "@/lib/session";
import {
  computeCurrentStreak,
  computeLeaderboardAndUserStats,
  getIstDateString,
  getIstDayUtcBounds,
} from "@/lib/stats-server";
import { getSupabaseServer } from "@/lib/supabase-server";
import type { Language, OptionKey } from "@/types";

export interface WrongAnswerDTO {
  questionId: string;
  categoryId: string;
  categoryNameEn: string;
  categorySlug: string;
  categorySortOrder: number;
  subcategoryLabel: string;
  language: Language;
  text: string;
  options: Record<OptionKey, string>;
  lastChosen: OptionKey;
}

export async function getUserHeaderStatsAction() {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, todayCount: 0, streakDays: 0 };

  try {
    const { todayCount, currentUserStreak } =
      await computeLeaderboardAndUserStats(user.id);
    return { ok: true as const, todayCount, streakDays: currentUserStreak };
  } catch {
    return { ok: false as const, todayCount: 0, streakDays: 0 };
  }
}

export async function getLeaderboardAction() {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const { leaderboard, todayCount, currentUserStreak } =
      await computeLeaderboardAndUserStats(user.id);
    return {
      ok: true as const,
      leaderboard,
      todayCount,
      streakDays: currentUserStreak,
    };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

export async function getWrongAnswersAction() {
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const { data: attemptsData, error: attErr } = await supabase
      .from("attempts")
      .select("question_id, chosen_option, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    if (attErr) {
      return {
        ok: false as const,
        error: "Database is unreachable. Tap to retry.",
      };
    }

    // Latest attempt per question
    const latestMap = new Map<string, OptionKey>();
    for (const a of attemptsData ?? []) {
      latestMap.set(a.question_id, a.chosen_option as OptionKey);
    }

    const visuals = Object.fromEntries(
      CATEGORIES.map((c) => [
        c.id,
        { iconName: c.iconName, theme: c.theme },
      ])
    );

    const attemptedIds = Array.from(latestMap.keys());
    if (attemptedIds.length === 0) {
      return { ok: true as const, items: [] as WrongAnswerDTO[], visuals };
    }

    const [questionsRes, subsRes, catsRes] = await Promise.all([
      supabase
        .from("questions")
        .select(
          "id, subcategory_id, language, text, option_a, option_b, option_c, option_d, answer"
        )
        .in("id", attemptedIds)
        .eq("is_deleted", false),
      supabase.from("subcategories").select("id, category_id, name, year"),
      supabase
        .from("categories")
        .select("id, slug, name_en, sort_order")
        .order("sort_order", { ascending: true }),
    ]);

    const subMap = new Map((subsRes.data ?? []).map((s) => [s.id, s]));
    const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c]));

    const items: WrongAnswerDTO[] = [];
    for (const q of questionsRes.data ?? []) {
      const lastChosen = latestMap.get(q.id);
      if (!lastChosen || lastChosen === q.answer) continue;

      const sub = subMap.get(q.subcategory_id);
      const cat = sub ? catMap.get(sub.category_id) : undefined;
      if (!cat || !sub) continue;

      const subcategoryLabel = sub.year ? `${sub.name} ${sub.year}` : sub.name;

      items.push({
        questionId: q.id,
        categoryId: cat.id,
        categoryNameEn: cat.name_en,
        categorySlug: cat.slug,
        categorySortOrder: cat.sort_order,
        subcategoryLabel,
        language: q.language as Language,
        text: q.text,
        options: {
          A: q.option_a,
          B: q.option_b,
          C: q.option_c,
          D: q.option_d,
        },
        lastChosen,
      });
    }

    return { ok: true as const, items, visuals };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

export async function retryWrongAnswerAction(
  questionId: string,
  chosen: OptionKey
): Promise<
  | {
      ok: true;
      isCorrect: boolean;
      answer: OptionKey;
      explanation: string;
      sourceLine: string | null;
      todayCount: number;
      streakDays?: number;
    }
  | { ok: false; error: string }
> {
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false, error: "Please log in again." };

  try {
    const supabase = getSupabaseServer();
    const todayIst = getIstDateString();
    const { startIso, endIso } = getIstDayUtcBounds(todayIst);

    const [qRes, todayAttemptsRes] = await Promise.all([
      supabase
        .from("questions")
        .select("id, answer, explanation, source_line")
        .eq("id", questionId)
        .eq("is_deleted", false)
        .maybeSingle(),
      supabase
        .from("attempts")
        .select("question_id")
        .eq("user_id", userId)
        .gte("created_at", startIso)
        .lt("created_at", endIso),
    ]);

    const q = qRes.data;
    if (qRes.error || !q) {
      return { ok: false, error: "Not saved, tap to retry" };
    }

    const { error: insertErr } = await supabase.from("attempts").insert({
      user_id: userId,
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
          { user_id: userId, streak_date: todayIst, completed: true },
          { onConflict: "user_id,streak_date" }
        );
      const { data: streakRows } = await supabase
        .from("streak_days")
        .select("streak_date")
        .eq("user_id", userId)
        .eq("completed", true);
      streakDays = computeCurrentStreak(
        (streakRows ?? []).map((s) => s.streak_date)
      );
    }

    return {
      ok: true,
      isCorrect: chosen === q.answer,
      answer: q.answer as OptionKey,
      explanation: q.explanation,
      sourceLine: q.source_line,
      todayCount: distinctToday.size,
      streakDays,
    };
  } catch {
    return { ok: false, error: "Not saved, tap to retry" };
  }
}

export interface SavedQuestionDTO {
  questionId: string;
  categoryNameEn: string;
  subcategoryLabel: string;
  language: Language;
  text: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string;
  sourceLine: string | null;
}

export async function getBookmarkedQuestionsAction() {
  const userId = await getSessionUserIdFromCookie();
  if (!userId) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const { data: bms, error: bmErr } = await supabase
      .from("bookmarks")
      .select("question_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (bmErr) {
      return {
        ok: false as const,
        error: "Database is unreachable. Tap to retry.",
      };
    }

    const qIds = (bms ?? []).map((b) => b.question_id);
    if (qIds.length === 0) {
      return { ok: true as const, items: [] as SavedQuestionDTO[] };
    }

    const [qsRes, subsRes, catsRes] = await Promise.all([
      supabase
        .from("questions")
        .select(
          "id, subcategory_id, language, text, option_a, option_b, option_c, option_d, answer, explanation, source_line"
        )
        .in("id", qIds)
        .eq("is_deleted", false),
      supabase.from("subcategories").select("id, category_id, name, year"),
      supabase.from("categories").select("id, name_en"),
    ]);

    const qMap = new Map((qsRes.data ?? []).map((q) => [q.id, q]));
    const subMap = new Map((subsRes.data ?? []).map((s) => [s.id, s]));
    const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c]));

    const items: SavedQuestionDTO[] = [];
    for (const qId of qIds) {
      const q = qMap.get(qId);
      if (!q) continue;
      const sub = subMap.get(q.subcategory_id);
      const cat = sub ? catMap.get(sub.category_id) : undefined;
      if (!sub || !cat) continue;

      items.push({
        questionId: q.id,
        categoryNameEn: cat.name_en,
        subcategoryLabel: sub.year ? `${sub.name} ${sub.year}` : sub.name,
        language: q.language as Language,
        text: q.text,
        options: {
          A: q.option_a,
          B: q.option_b,
          C: q.option_c,
          D: q.option_d,
        },
        answer: q.answer as OptionKey,
        explanation: q.explanation,
        sourceLine: q.source_line,
      });
    }

    return { ok: true as const, items };
  } catch {
    return {
      ok: false as const,
      error: "Database is unreachable. Tap to retry.",
    };
  }
}

export async function getProfileStatsAction() {
  const user = await getSessionUser();
  if (!user) return { ok: false as const, solved: 0, accuracy: 0, streak: 0 };

  try {
    const { leaderboard, currentUserStreak } =
      await computeLeaderboardAndUserStats(user.id);
    const mine = leaderboard.find((e) => e.userId === user.id);
    return {
      ok: true as const,
      solved: mine?.solved ?? 0,
      accuracy: mine?.accuracy ?? 0,
      streak: currentUserStreak,
    };
  } catch {
    return { ok: false as const, solved: 0, accuracy: 0, streak: 0 };
  }
}
