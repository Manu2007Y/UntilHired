"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CalendarDays,
  Flame,
  Play,
  RefreshCw,
  Trophy,
} from "lucide-react";
import { getHomeBundleAction } from "@/app/actions/practice";
import { useApp } from "@/context/app-context";
import { CategoryIcon } from "@/components/ui/category-icon";
import { ProgressRing } from "@/components/ui/progress-ring";
import type { LeaderboardEntry } from "@/types";
import type { LastPractisedInfo, PublicCategory } from "@/types/practice";
import { cn, getInitials } from "@/lib/utils";

export default function HomePage() {
  const {
    user,
    language,
    selectedYear,
    setSelectedYear,
    todayCount,
    streakDays,
    homeCache,
    setHomeCache,
    applyHeaderStats,
    setOpenReportsCount,
  } = useApp();

  const cacheKey = `${language}-${selectedYear}`;
  const hasMatchingCache = homeCache?.key === cacheKey;

  const [years, setYears] = useState<number[]>(
    hasMatchingCache ? homeCache.years : [2026]
  );
  const [categories, setCategories] = useState<PublicCategory[]>(
    hasMatchingCache ? homeCache.categories : []
  );
  const [lastPractised, setLastPractised] = useState<LastPractisedInfo | null>(
    hasMatchingCache ? homeCache.lastPractised ?? null : null
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(
    hasMatchingCache ? homeCache.leaderboard : []
  );
  const [wrongCount, setWrongCount] = useState<number>(
    hasMatchingCache ? homeCache.wrongCount : 0
  );
  const [loading, setLoading] = useState(!hasMatchingCache);
  const [error, setError] = useState<string | null>(null);

  const loadHome = useCallback(async () => {
    if (!hasMatchingCache) {
      setLoading(true);
    }
    setError(null);
    const res = await getHomeBundleAction(language, selectedYear);
    if (!res.ok) {
      if (!hasMatchingCache) {
        setError(res.error);
      }
    } else {
      setYears(res.years);
      setCategories(res.categories);
      setLastPractised(res.lastPractised);
      setLeaderboard(res.leaderboard);
      setWrongCount(res.wrongCount);
      applyHeaderStats(res.todayCount, res.streakDays);
      setOpenReportsCount(res.openReportsCount);
      setHomeCache({
        key: cacheKey,
        years: res.years,
        categories: res.categories,
        subcategoriesByCatId: res.subcategoriesByCatId,
        lastPractised: res.lastPractised,
        openReportsCount: res.openReportsCount,
        leaderboard: res.leaderboard,
        wrongCount: res.wrongCount,
      });
    }
    setLoading(false);
  }, [
    language,
    selectedYear,
    cacheKey,
    hasMatchingCache,
    applyHeaderStats,
    setHomeCache,
    setOpenReportsCount,
  ]);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  const remainingForStreak = Math.max(0, 10 - todayCount);
  const goalPct = Math.min(100, Math.round((todayCount / 10) * 100));

  const topThree = leaderboard.slice(0, 3);
  const currentUserRank =
    leaderboard.findIndex((e) => e.userId === user?.id) + 1;
  const currentUserEntry = leaderboard.find((e) => e.userId === user?.id);

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      {/* Today's Goal Banner */}
      <section
        aria-label="Daily streak goal"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5 dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-streak-soft text-streak dark:bg-amber-950/60">
              <Flame className="h-4 w-4 fill-streak" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                <span className="hidden md:inline">
                  Welcome back, {user?.displayName.split(" ")[0]}! •{" "}
                </span>
                Today&apos;s Goal: {todayCount}/10 Questions
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {remainingForStreak > 0
                  ? `${remainingForStreak} more question${remainingForStreak === 1 ? "" : "s"} for streak day!`
                  : "Streak day completed! Keep going!"}
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-primary dark:text-indigo-400">
            {goalPct}%
          </span>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${goalPct}%` }}
          />
        </div>
      </section>

      {/* Continue Last Practised & Saved Shortcut */}
      {!loading && (lastPractised || true) && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          {lastPractised && (
            <Link
              href={`/practice/${lastPractised.subcategoryId}`}
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-primary-soft/50 px-4 py-3 transition-colors hover:bg-primary-soft sm:col-span-8 dark:border-indigo-900/60 dark:bg-indigo-950/30"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-primary dark:text-indigo-300">
                    Continue Practising
                  </p>
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                    {lastPractised.categoryNameEn} ·{" "}
                    {lastPractised.subcategoryLabel}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-primary shadow-xs dark:bg-slate-900 dark:text-indigo-300">
                {lastPractised.solved}/{lastPractised.total}
              </span>
            </Link>
          )}
          <Link
            href="/saved"
            className={cn(
              "flex min-h-[56px] items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-100 dark:hover:bg-slate-900",
              lastPractised ? "sm:col-span-4" : "sm:col-span-12"
            )}
          >
            <span className="flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-primary" aria-hidden="true" />
              Saved Questions
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </Link>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="mt-5 grid grid-cols-1 gap-6 md:mt-6 md:grid-cols-12">
        {/* Left: Years -> Topics */}
        <div className="md:col-span-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays
                className="h-4 w-4 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <h1 className="text-base font-bold text-slate-900 md:text-lg dark:text-slate-50">
                Topics ({selectedYear})
              </h1>
            </div>

            <div
              role="group"
              aria-label="Select year"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-[#0F172A]"
            >
              {years.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={cn(
                    "min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
                    selectedYear === yr
                      ? "bg-primary text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                  )}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
              <p className="text-sm font-semibold text-red-800 dark:text-red-200">
                {error}
              </p>
              <button
                type="button"
                onClick={loadHome}
                className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[88px] animate-pulse rounded-2xl border border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
              {categories.map((category) => {
                const pct =
                  category.total > 0
                    ? Math.round((category.solved / category.total) * 100)
                    : 0;

                return (
                  <Link
                    key={category.id}
                    href={`/category/${selectedYear}/${category.slug}`}
                    className={cn(
                      "group flex min-h-[84px] items-center justify-between gap-3 rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99]",
                      category.theme.cardBg,
                      category.theme.cardBorder
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={cn(
                          "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                          category.theme.iconBg,
                          category.theme.iconText
                        )}
                      >
                        <CategoryIcon
                          name={category.iconName}
                          className="h-5 w-5"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="telugu-text text-[15px] font-semibold leading-snug text-slate-900 dark:text-slate-50">
                          {category.nameTe}
                        </p>
                        <p className="mt-0.5 text-sm font-medium leading-snug text-slate-700 dark:text-slate-300">
                          {category.nameEn}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {category.total > 0
                            ? `${category.solved}/${category.total} solved`
                            : "0 questions · Coming soon"}
                        </p>
                      </div>
                    </div>

                    <ProgressRing
                      percentage={pct}
                      color={category.theme.ringColor}
                      size={48}
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Desktop Summary Cards */}
        <aside className="hidden md:col-span-4 md:flex md:flex-col md:gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
                <Trophy className="h-4 w-4 text-primary" aria-hidden="true" />
                Leaderboard Summary
              </h2>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline dark:text-indigo-400"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {topThree.map((entry, idx) => (
                <div
                  key={entry.userId}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <span className="inline-block text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    #{idx + 1}
                  </span>
                  <div className="mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary dark:bg-indigo-950 dark:text-indigo-300">
                    {getInitials(entry.displayName)}
                  </div>
                  <p className="mt-1.5 truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {entry.displayName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {entry.solved} solved
                  </p>
                </div>
              ))}
            </div>

            {currentUserEntry && (
              <div className="mt-3 flex items-center justify-between rounded-xl bg-primary-soft/70 px-3 py-2 text-xs font-semibold text-primary dark:bg-indigo-950/50 dark:text-indigo-300">
                <span>
                  #{currentUserRank} You ({currentUserEntry.displayName})
                </span>
                <span>{currentUserEntry.solved} solved</span>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
              <AlertTriangle
                className="h-4 w-4 text-wrong"
                aria-hidden="true"
              />
              Wrong Answers
            </h2>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                {wrongCount}{" "}
                <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {wrongCount === 1 ? "Mistake" : "Mistakes"}
                </span>
              </p>
              <Link
                href="/wrong-answers"
                className="inline-flex min-h-[38px] items-center rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
              >
                Retry Mistakes
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200/80 bg-streak-soft/50 p-5 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Current Streak
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-50">
                  {streakDays} Days
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-streak dark:bg-amber-900/50">
                <Flame className="h-6 w-6 fill-streak" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 text-xs text-amber-900/80 dark:text-amber-200/80">
              Answer 10 different questions a day (IST) to keep your streak alive.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
