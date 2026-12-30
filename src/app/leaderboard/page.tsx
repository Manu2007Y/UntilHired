"use client";

import { Crown, Flame } from "lucide-react";
import { SAMPLE_LEADERBOARD } from "@/data/sample-data";
import { useApp } from "@/context/app-context";
import { cn, getInitials } from "@/lib/utils";

export default function LeaderboardPage() {
  const { user } = useApp();

  const sorted = [...SAMPLE_LEADERBOARD].sort((a, b) => {
    if (b.solved !== a.solved) return b.solved - a.solved;
    return b.accuracy - a.accuracy;
  });

  const first = sorted[0];
  const second = sorted[1];
  const third = sorted[2];
  const rest = sorted.slice(3);

  const podium = [
    { entry: second, rank: 2, elevated: false },
    { entry: first, rank: 1, elevated: true },
    { entry: third, rank: 3, elevated: false },
  ];

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Leaderboard
        </h1>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          All-Time • Unique Solved (Telugu &amp; English combined)
        </p>
      </div>

      {/* Top 3 Podium */}
      <div className="grid grid-cols-3 items-end gap-2.5 sm:gap-4">
        {podium.map(({ entry, rank, elevated }) => {
          if (!entry) return null;
          const isMe = entry.userId === user?.id;
          return (
            <div
              key={entry.userId}
              className={cn(
                "relative flex flex-col items-center rounded-2xl border bg-white p-3 text-center shadow-sm dark:bg-[#0F172A]",
                elevated
                  ? "border-amber-300 pb-4 pt-5 ring-1 ring-amber-200 dark:border-amber-700/70 dark:ring-amber-900/50"
                  : "border-slate-200 py-3 dark:border-slate-800",
                isMe && "bg-primary-soft/40 dark:bg-indigo-950/30"
              )}
            >
              {rank === 1 && (
                <Crown
                  className="mb-1 h-5 w-5 fill-streak text-streak"
                  aria-label="1st place"
                />
              )}
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                #{rank}
              </span>

              <div
                className={cn(
                  "mt-1.5 flex items-center justify-center rounded-full font-bold",
                  elevated ? "h-12 w-12 text-sm" : "h-10 w-10 text-xs",
                  rank === 1
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                    : "bg-primary-soft text-primary dark:bg-indigo-950 dark:text-indigo-300"
                )}
              >
                {getInitials(entry.displayName)}
              </div>

              <p className="mt-2 w-full truncate text-xs font-bold text-slate-900 sm:text-sm dark:text-slate-50">
                {entry.displayName}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-primary dark:text-indigo-400">
                {entry.solved} Solved
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {entry.accuracy}% Acc
              </p>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-streak-soft px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                <Flame
                  className="h-3 w-3 fill-streak text-streak"
                  aria-hidden="true"
                />
                {entry.streak}
              </span>
            </div>
          );
        })}
      </div>

      {/* Ranked List (4+) */}
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span>Rank</span>
          <span>Streak</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rest.map((entry, idx) => {
            const rank = idx + 4;
            const isMe = entry.userId === user?.id;
            return (
              <div
                key={entry.userId}
                className={cn(
                  "flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5",
                  isMe &&
                    "bg-primary-soft/70 dark:bg-indigo-950/40"
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="w-5 text-center text-sm font-bold text-slate-500 dark:text-slate-400">
                    {rank}
                  </span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {getInitials(entry.displayName)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                      {isMe ? `You (${entry.displayName})` : entry.displayName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.solved} Solved • {entry.accuracy}% Acc
                    </p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <Flame
                    className="h-3.5 w-3.5 fill-streak text-streak"
                    aria-hidden="true"
                  />
                  {entry.streak}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
