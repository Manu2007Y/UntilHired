import { getSupabaseServer } from "@/lib/supabase-server";
import type { CategoryBreakdownItem, LeaderboardEntry } from "@/types";

/**
 * Returns YYYY-MM-DD in Asia/Kolkata (IST) for a given Date.
 */
export function getIstDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Returns UTC ISO bounds [startIso, endIso) for an IST date string (YYYY-MM-DD).
 */
export function getIstDayUtcBounds(istDate: string): {
  startIso: string;
  endIso: string;
} {
  const start = new Date(`${istDate}T00:00:00+05:30`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

function shiftIstDate(istDate: string, deltaDays: number): string {
  const d = new Date(`${istDate}T12:00:00+05:30`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return getIstDateString(d);
}

/**
 * Computes consecutive completed streak days ending today or yesterday (IST).
 */
export function computeCurrentStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const set = new Set(completedDates);
  const today = getIstDateString();
  const yesterday = shiftIstDate(today, -1);

  let cursor = set.has(today) ? today : set.has(yesterday) ? yesterday : null;
  if (!cursor) return 0;

  let streak = 0;
  while (cursor && set.has(cursor)) {
    streak += 1;
    cursor = shiftIstDate(cursor, -1);
  }
  return streak;
}

/**
 * Checks if the user has answered >= 10 distinct questions today (IST)
 * and records the completed streak day if so.
 */
export async function recordStreakDayIfEligible(userId: string): Promise<void> {
  const supabase = getSupabaseServer();
  const todayIst = getIstDateString();
  const { startIso, endIso } = getIstDayUtcBounds(todayIst);

  const { data: todayAttempts } = await supabase
    .from("attempts")
    .select("question_id")
    .eq("user_id", userId)
    .gte("created_at", startIso)
    .lt("created_at", endIso);

  const distinctToday = new Set(
    (todayAttempts ?? []).map((a) => a.question_id)
  );

  if (distinctToday.size >= 10) {
    await supabase
      .from("streak_days")
      .upsert(
        { user_id: userId, streak_date: todayIst, completed: true },
        { onConflict: "user_id,streak_date" }
      );
  }
}

export async function computeLeaderboardAndUserStats(
  currentUserId?: string
): Promise<{
  leaderboard: LeaderboardEntry[];
  todayCount: number;
  currentUserStreak: number;
}> {
  const supabase = getSupabaseServer();

  const [usersRes, questionsRes, attemptsRes, streakRes, catsRes, subsRes] =
    await Promise.all([
      supabase.from("users").select("id, username, display_name"),
      supabase
        .from("questions")
        .select("id, answer, subcategory_id")
        .eq("is_deleted", false),
      supabase
        .from("attempts")
        .select("user_id, question_id, chosen_option, created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("streak_days")
        .select("user_id, streak_date")
        .eq("completed", true),
      supabase
        .from("categories")
        .select("id, slug, name_en, sort_order")
        .order("sort_order", { ascending: true }),
      supabase.from("subcategories").select("id, category_id"),
    ]);

  const users = usersRes.data ?? [];
  const subToCat = new Map(
    (subsRes.data ?? []).map((s) => [s.id, s.category_id])
  );
  const categories = catsRes.data ?? [];
  const totalByCat = new Map<string, number>();
  const questionMeta = new Map<
    string,
    { answer: string; categoryId: string | undefined }
  >();

  for (const q of questionsRes.data ?? []) {
    const catId = q.subcategory_id ? subToCat.get(q.subcategory_id) : undefined;
    questionMeta.set(q.id, { answer: q.answer, categoryId: catId });
    if (catId) {
      totalByCat.set(catId, (totalByCat.get(catId) ?? 0) + 1);
    }
  }

  // First attempt per (user_id, question_id) for non-deleted questions
  const firstAttemptByUser = new Map<string, Map<string, string>>();
  const todayIst = getIstDateString();
  const { startIso, endIso } = getIstDayUtcBounds(todayIst);
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  const todayDistinctForCurrentUser = new Set<string>();

  for (const a of attemptsRes.data ?? []) {
    const ts = new Date(a.created_at).getTime();
    if (
      currentUserId &&
      a.user_id === currentUserId &&
      ts >= startMs &&
      ts < endMs
    ) {
      todayDistinctForCurrentUser.add(a.question_id);
    }

    if (!questionMeta.has(a.question_id)) continue; // Ignore deleted questions

    let userMap = firstAttemptByUser.get(a.user_id);
    if (!userMap) {
      userMap = new Map<string, string>();
      firstAttemptByUser.set(a.user_id, userMap);
    }
    if (!userMap.has(a.question_id)) {
      userMap.set(a.question_id, a.chosen_option);
    }
  }

  const streakDatesByUser = new Map<string, string[]>();
  for (const s of streakRes.data ?? []) {
    const arr = streakDatesByUser.get(s.user_id);
    if (arr) arr.push(s.streak_date);
    else streakDatesByUser.set(s.user_id, [s.streak_date]);
  }

  const leaderboard: LeaderboardEntry[] = users.map((u) => {
    const firstMap = firstAttemptByUser.get(u.id);
    const solved = firstMap ? firstMap.size : 0;
    let correctFirst = 0;
    const solvedByCat = new Map<string, number>();
    const correctByCat = new Map<string, number>();

    if (firstMap) {
      for (const [qId, chosen] of firstMap.entries()) {
        const meta = questionMeta.get(qId);
        if (!meta) continue;
        const isCorrect = meta.answer === chosen;
        if (isCorrect) correctFirst += 1;

        if (meta.categoryId) {
          solvedByCat.set(
            meta.categoryId,
            (solvedByCat.get(meta.categoryId) ?? 0) + 1
          );
          if (isCorrect) {
            correctByCat.set(
              meta.categoryId,
              (correctByCat.get(meta.categoryId) ?? 0) + 1
            );
          }
        }
      }
    }
    const accuracy = solved > 0 ? Math.round((correctFirst / solved) * 100) : 0;
    const streak = computeCurrentStreak(streakDatesByUser.get(u.id) ?? []);

    const categoryBreakdown: CategoryBreakdownItem[] = categories.map((c) => {
      const catSolved = solvedByCat.get(c.id) ?? 0;
      const catCorrect = correctByCat.get(c.id) ?? 0;
      const catTotal = totalByCat.get(c.id) ?? 0;
      const catAccuracy =
        catSolved > 0 ? Math.round((catCorrect / catSolved) * 100) : 0;
      return {
        categoryId: c.id,
        slug: c.slug,
        nameEn: c.name_en,
        sortOrder: c.sort_order,
        solved: catSolved,
        total: catTotal,
        accuracy: catAccuracy,
      };
    });

    return {
      userId: u.id,
      username: u.username,
      displayName: u.display_name,
      solved,
      accuracy,
      streak,
      categoryBreakdown,
    };
  });

  leaderboard.sort((a, b) => {
    if (b.solved !== a.solved) return b.solved - a.solved;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return a.username.localeCompare(b.username);
  });

  const currentUserStreak = currentUserId
    ? computeCurrentStreak(streakDatesByUser.get(currentUserId) ?? [])
    : 0;

  return {
    leaderboard,
    todayCount: todayDistinctForCurrentUser.size,
    currentUserStreak,
  };
}
