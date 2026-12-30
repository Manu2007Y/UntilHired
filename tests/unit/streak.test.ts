import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let mockTodayAttempts: { question_id: string }[] = [];
const mockUpsert = vi.fn().mockResolvedValue({ error: null });

vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServer: () => ({
    from: (table: string) => {
      if (table === "attempts") {
        return {
          select: () => ({
            eq: () => ({
              gte: () => ({
                lt: () =>
                  Promise.resolve({ data: mockTodayAttempts, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === "streak_days") {
        return {
          upsert: (...args: unknown[]) => mockUpsert(...args),
        };
      }
      return {};
    },
  }),
}));

import {
  computeCurrentStreak,
  getIstDateString,
  getIstDayUtcBounds,
  recordStreakDayIfEligible,
} from "@/lib/stats-server";

describe("streak calculation in Asia/Kolkata time", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockTodayAttempts = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("computes IST date boundaries accurately around midnight IST (18:30 UTC)", () => {
    // 2026-04-10T18:29:59Z == 2026-04-10T23:59:59+05:30 (still April 10 in IST)
    expect(getIstDateString(new Date("2026-04-10T18:29:59.000Z"))).toBe(
      "2026-04-10"
    );
    // 2026-04-10T18:30:00Z == 2026-04-11T00:00:00+05:30 (April 11 in IST)
    expect(getIstDateString(new Date("2026-04-10T18:30:00.000Z"))).toBe(
      "2026-04-11"
    );

    const bounds = getIstDayUtcBounds("2026-04-10");
    expect(bounds).toEqual({
      startIso: "2026-04-09T18:30:00.000Z",
      endIso: "2026-04-10T18:30:00.000Z",
    });
  });

  it("carries over yesterday's streak during today before today is completed", () => {
    // Set current time to 2026-04-10 10:00 IST
    vi.setSystemTime(new Date("2026-04-10T10:00:00+05:30"));

    expect(computeCurrentStreak([])).toBe(0);
    // Yesterday (09) and day before (08) completed, today (10) not yet
    expect(computeCurrentStreak(["2026-04-08", "2026-04-09"])).toBe(2);
    // Today (10) also completed
    expect(
      computeCurrentStreak(["2026-04-08", "2026-04-09", "2026-04-10"])
    ).toBe(3);
    // Gap on 09 -> streak broken
    expect(computeCurrentStreak(["2026-04-07", "2026-04-08"])).toBe(0);
  });

  it("handles month/year boundary rollovers and duplicate/unsorted streak dates", () => {
    // 2026-01-01 IST -> yesterday is 2025-12-31
    vi.setSystemTime(new Date("2026-01-01T09:00:00+05:30"));
    expect(
      computeCurrentStreak([
        "2025-12-31",
        "2025-12-30",
        "2025-12-31",
        "2026-01-01",
      ])
    ).toBe(3);

    // 2026-03-01 IST (non-leap year) -> yesterday is 2026-02-28
    vi.setSystemTime(new Date("2026-03-01T09:00:00+05:30"));
    expect(computeCurrentStreak(["2026-02-28", "2026-02-27"])).toBe(2);
  });

  it("records a streak day only after 10 unique questions are answered in the IST day", async () => {
    vi.setSystemTime(new Date("2026-04-10T20:00:00+05:30"));

    // 9 unique questions -> not eligible
    mockTodayAttempts = Array.from({ length: 9 }, (_, i) => ({
      question_id: `q-${i + 1}`,
    }));
    await recordStreakDayIfEligible("user-1");
    expect(mockUpsert).not.toHaveBeenCalled();

    // 10 attempts across only 5 unique questions (re-solved after reset) -> not eligible
    mockTodayAttempts = [
      ...Array.from({ length: 5 }, (_, i) => ({ question_id: `q-${i + 1}` })),
      ...Array.from({ length: 5 }, (_, i) => ({ question_id: `q-${i + 1}` })),
    ];
    await recordStreakDayIfEligible("user-1");
    expect(mockUpsert).not.toHaveBeenCalled();

    // 10 unique questions -> eligible!
    mockTodayAttempts = Array.from({ length: 10 }, (_, i) => ({
      question_id: `q-${i + 1}`,
    }));
    await recordStreakDayIfEligible("user-1");
    expect(mockUpsert).toHaveBeenCalledWith(
      { user_id: "user-1", streak_date: "2026-04-10", completed: true },
      { onConflict: "user_id,streak_date" }
    );
  });
});
