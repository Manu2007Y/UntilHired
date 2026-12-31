import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface MockData {
  users: { id: string; username: string; display_name: string }[];
  categories: { id: string; slug: string; name_en: string; sort_order: number }[];
  subcategories: { id: string; category_id: string }[];
  questions: {
    id: string;
    answer: string;
    subcategory_id?: string;
    is_deleted?: boolean;
  }[];
  attempts: {
    user_id: string;
    question_id: string;
    chosen_option: string;
    created_at: string;
  }[];
  streak_days: { user_id: string; streak_date: string; completed: boolean }[];
}

let mockDb: MockData;

vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServer: () => ({
    from: (table: string) => {
      if (table === "users") {
        return {
          select: () => Promise.resolve({ data: mockDb.users, error: null }),
        };
      }
      if (table === "questions") {
        return {
          select: () => ({
            eq: (_col: string, val: boolean) =>
              Promise.resolve({
                data: mockDb.questions.filter(
                  (q) => Boolean(q.is_deleted) === val
                ),
                error: null,
              }),
          }),
        };
      }
      if (table === "attempts") {
        return {
          select: () => ({
            order: () =>
              Promise.resolve({
                data: [...mockDb.attempts].sort(
                  (a, b) =>
                    new Date(a.created_at).getTime() -
                    new Date(b.created_at).getTime()
                ),
                error: null,
              }),
          }),
        };
      }
      if (table === "streak_days") {
        return {
          select: () => ({
            eq: () =>
              Promise.resolve({
                data: mockDb.streak_days.filter((s) => s.completed),
                error: null,
              }),
          }),
        };
      }
      if (table === "categories") {
        return {
          select: () => ({
            order: () =>
              Promise.resolve({ data: mockDb.categories, error: null }),
          }),
        };
      }
      if (table === "subcategories") {
        return {
          select: () =>
            Promise.resolve({ data: mockDb.subcategories, error: null }),
        };
      }
      return {};
    },
  }),
}));

import { computeLeaderboardAndUserStats } from "@/lib/stats-server";

describe("leaderboard ranking, accuracy, and admin edits/deletions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-10T12:00:00+05:30"));
    mockDb = {
      users: [
        { id: "u1", username: "anita", display_name: "Anita" },
        { id: "u2", username: "bharat", display_name: "Bharat" },
        { id: "u3", username: "charan", display_name: "Charan" },
      ],
      categories: [
        {
          id: "c1",
          slug: "telangana-special",
          name_en: "Telangana Special",
          sort_order: 1,
        },
        {
          id: "c2",
          slug: "sports",
          name_en: "Sports",
          sort_order: 2,
        },
      ],
      subcategories: [
        { id: "s1", category_id: "c1" },
        { id: "s2", category_id: "c2" },
      ],
      questions: [
        { id: "q1", answer: "A", subcategory_id: "s1" },
        { id: "q2", answer: "B", subcategory_id: "s1" },
      ],
      attempts: [],
      streak_days: [],
    };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses only the first attempt per question for accuracy and breaks ties by accuracy then username", async () => {
    mockDb.attempts = [
      // anita: 2 solved, 1/2 first attempts right (50%) - even though she re-solved q2 right later
      {
        user_id: "u1",
        question_id: "q1",
        chosen_option: "A",
        created_at: "2026-04-10T09:00:00+05:30",
      },
      {
        user_id: "u1",
        question_id: "q2",
        chosen_option: "C", // wrong first attempt
        created_at: "2026-04-10T09:01:00+05:30",
      },
      {
        user_id: "u1",
        question_id: "q2",
        chosen_option: "B", // right on re-solve after reset -> ignored for accuracy
        created_at: "2026-04-10T09:05:00+05:30",
      },
      // bharat: 2 solved, 2/2 first attempts right (100%)
      {
        user_id: "u2",
        question_id: "q1",
        chosen_option: "A",
        created_at: "2026-04-10T09:00:00+05:30",
      },
      {
        user_id: "u2",
        question_id: "q2",
        chosen_option: "B",
        created_at: "2026-04-10T09:01:00+05:30",
      },
      // charan: 2 solved, 1/2 first attempts right (50%) -> ties anita, loses alphabetically
      {
        user_id: "u3",
        question_id: "q1",
        chosen_option: "A",
        created_at: "2026-04-10T09:00:00+05:30",
      },
      {
        user_id: "u3",
        question_id: "q2",
        chosen_option: "D",
        created_at: "2026-04-10T09:01:00+05:30",
      },
    ];

    const { leaderboard } = await computeLeaderboardAndUserStats("u1");
    expect(leaderboard.map((e) => [e.username, e.solved, e.accuracy])).toEqual([
      ["bharat", 2, 100],
      ["anita", 2, 50],
      ["charan", 2, 50],
    ]);
  });

  it("recalculates accuracy when admin edits a question's correct answer", async () => {
    mockDb.attempts = [
      {
        user_id: "u1",
        question_id: "q1",
        chosen_option: "C",
        created_at: "2026-04-10T09:00:00+05:30",
      },
    ];

    // Before edit: answer is A, anita chose C -> 0%
    let res = await computeLeaderboardAndUserStats("u1");
    expect(res.leaderboard.find((e) => e.username === "anita")).toMatchObject({
      solved: 1,
      accuracy: 0,
    });

    // Admin edits q1 answer to C
    mockDb.questions[0].answer = "C";
    res = await computeLeaderboardAndUserStats("u1");
    expect(res.leaderboard.find((e) => e.username === "anita")).toMatchObject({
      solved: 1,
      accuracy: 100,
    });
  });

  it("removes deleted questions from solved count and accuracy while keeping earned streak days", async () => {
    mockDb.attempts = [
      {
        user_id: "u1",
        question_id: "q1",
        chosen_option: "A",
        created_at: "2026-04-10T09:00:00+05:30",
      },
      {
        user_id: "u1",
        question_id: "q2",
        chosen_option: "C", // wrong
        created_at: "2026-04-10T09:01:00+05:30",
      },
    ];
    mockDb.streak_days = [
      { user_id: "u1", streak_date: "2026-04-10", completed: true },
    ];

    // Soft-delete q2
    mockDb.questions[1].is_deleted = true;

    const { leaderboard, currentUserStreak } =
      await computeLeaderboardAndUserStats("u1");
    expect(leaderboard.find((e) => e.username === "anita")).toMatchObject({
      solved: 1,
      accuracy: 100,
      streak: 1,
    });
    expect(currentUserStreak).toBe(1);
    // Users with 0 attempts still appear with 0 solved and 0% accuracy
    expect(leaderboard.find((e) => e.username === "bharat")).toMatchObject({
      solved: 0,
      accuracy: 0,
      streak: 0,
    });
    // Category breakdown includes both solved and 0-solved categories
    expect(
      leaderboard.find((e) => e.username === "anita")?.categoryBreakdown
    ).toEqual([
      {
        categoryId: "c1",
        slug: "telangana-special",
        nameEn: "Telangana Special",
        sortOrder: 1,
        solved: 1,
        total: 1,
        accuracy: 100,
      },
      {
        categoryId: "c2",
        slug: "sports",
        nameEn: "Sports",
        sortOrder: 2,
        solved: 0,
        total: 0,
        accuracy: 0,
      },
    ]);
  });
});
