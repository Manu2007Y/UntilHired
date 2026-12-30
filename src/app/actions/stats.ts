"use server";

import { CATEGORIES } from "@/data/categories";
import { getSessionUser } from "@/lib/session";
import {
  computeLeaderboardAndUserStats,
  recordStreakDayIfEligible,
} from "@/lib/stats-server";
import { getSupabaseServer } from "@/lib/supabase-server";
import type { Language, OptionKey } from "@/types";

export interface WrongAnswerDTO {
  questionId: string;
  categoryId: string;
  categoryNameEn: string;
  categorySlug: string;
  categorySortOrder: number;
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
  const user = await getSessionUser();
  if (!user) return { ok: false as const, error: "Not logged in" };

  try {
    const supabase = getSupabaseServer();
    const [attemptsRes, questionsRes, subsRes, catsRes] = await Promise.all([
      supabase
        .from("attempts")
        .select("question_id, chosen_option, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true }),
      supabase
        .from("questions")
        .select(
          "id, subcategory_id, language, text, option_a, option_b, option_c, option_d, answer"
        )
        .eq("is_deleted", false),
      supabase.from("subcategories").select("id, category_id"),
      supabase
        .from("categories")
        .select("id, slug, name_en, sort_order")
        .order("sort_order", { ascending: true }),
    ]);

    // Latest attempt per question
    const latestMap = new Map<string, OptionKey>();
    for (const a of attemptsRes.data ?? []) {
      latestMap.set(a.question_id, a.chosen_option as OptionKey);
    }

    const subToCat = new Map(
      (subsRes.data ?? []).map((s) => [s.id, s.category_id])
    );
    const catMap = new Map((catsRes.data ?? []).map((c) => [c.id, c]));

    const items: WrongAnswerDTO[] = [];
    for (const q of questionsRes.data ?? []) {
      const lastChosen = latestMap.get(q.id);
      if (!lastChosen || lastChosen === q.answer) continue;

      const catId = subToCat.get(q.subcategory_id);
      const cat = catId ? catMap.get(catId) : undefined;
      if (!cat) continue;

      items.push({
        questionId: q.id,
        categoryId: cat.id,
        categoryNameEn: cat.name_en,
        categorySlug: cat.slug,
        categorySortOrder: cat.sort_order,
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

    // Also provide category visual metadata mapping
    const visuals = Object.fromEntries(
      CATEGORIES.map((c) => [
        c.id,
        { iconName: c.iconName, theme: c.theme },
      ])
    );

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
  | { ok: true; isCorrect: boolean; answer: OptionKey; explanation: string }
  | { ok: false; error: string }
> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Please log in again." };

  try {
    const supabase = getSupabaseServer();
    const { data: q, error: qErr } = await supabase
      .from("questions")
      .select("id, answer, explanation")
      .eq("id", questionId)
      .eq("is_deleted", false)
      .maybeSingle();

    if (qErr || !q) {
      return { ok: false, error: "Not saved, tap to retry" };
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
      isCorrect: chosen === q.answer,
      answer: q.answer as OptionKey,
      explanation: q.explanation,
    };
  } catch {
    return { ok: false, error: "Not saved, tap to retry" };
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
