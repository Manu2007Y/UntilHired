"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Flame, Languages, LogOut, Moon, ShieldCheck, Sun } from "lucide-react";
import { getProfileStatsAction } from "@/app/actions/stats";
import { useApp, type ThemePreference } from "@/context/app-context";
import type { Language } from "@/types";
import { cn, getInitials } from "@/lib/utils";

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const LANGUAGE_OPTIONS: { value: Language; label: string; isTelugu?: boolean }[] = [
  { value: "te", label: "తెలుగు", isTelugu: true },
  { value: "en", label: "English" },
];

export default function ProfilePage() {
  const {
    user,
    logout,
    theme,
    setTheme,
    language,
    setLanguage,
    streakDays,
    openReportsCount,
  } = useApp();
  const [stats, setStats] = useState({
    solved: 0,
    accuracy: 0,
    streak: streakDays,
  });

  useEffect(() => {
    getProfileStatsAction().then((res) => {
      if (res.ok) {
        setStats({
          solved: res.solved,
          accuracy: res.accuracy,
          streak: res.streak,
        });
      }
    });
  }, []);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-3xl md:px-0 md:pt-0">
      <h1 className="mb-4 text-xl font-bold text-slate-900 dark:text-slate-50">
        Profile
      </h1>

      {/* User Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-lg font-bold text-primary dark:bg-indigo-950 dark:text-indigo-300">
            {getInitials(user.displayName)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-lg font-bold text-slate-900 dark:text-slate-50">
                {user.displayName}
              </p>
              {user.role === "admin" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-indigo-950 dark:text-indigo-300">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Admin
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              @{user.username}
            </p>
          </div>
        </div>

        {/* Stats Row */}
        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-center dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Solved
            </p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-slate-50">
              {stats.solved}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Accuracy
            </p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 dark:text-slate-50">
              {stats.accuracy}%
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Streak
            </p>
            <p className="mt-0.5 inline-flex items-center justify-center gap-1 text-xl font-bold text-slate-900 dark:text-slate-50">
              <Flame
                className="h-4 w-4 fill-streak text-streak"
                aria-hidden="true"
              />
              {stats.streak}d
            </p>
          </div>
        </div>
      </div>

      {/* Language Switch */}
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <p className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <Languages className="h-4 w-4 text-primary" aria-hidden="true" />
          Question Language
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Choose Telugu or English for your practice questions.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = language === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLanguage(opt.value)}
                className={cn(
                  "flex min-h-[44px] items-center justify-center rounded-xl border text-xs font-semibold transition-colors",
                  opt.isTelugu && "telugu-text",
                  active
                    ? "border-primary bg-primary-soft text-primary dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme Switch */}
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
          Theme
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Light mode is default. Switch to Dark mode anytime.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary-soft text-primary dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Questions Link */}
      <Link
        href="/saved"
        className="mt-4 flex min-h-[54px] items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:bg-slate-900"
      >
        <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
          <Bookmark className="h-4 w-4 text-primary" aria-hidden="true" />
          Saved Questions
        </span>
        <span className="text-xs font-semibold text-primary dark:text-indigo-400">
          View
        </span>
      </Link>

      {/* Admin Panel Link (only shown to admin) */}
      {user.role === "admin" && (
        <Link
          href="/admin"
          className="mt-4 flex min-h-[56px] items-center justify-between rounded-2xl border border-indigo-200 bg-primary-soft/60 p-4 transition-colors hover:bg-primary-soft dark:border-indigo-900/60 dark:bg-indigo-950/30"
        >
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-primary dark:text-indigo-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Open Admin Panel
              {openReportsCount > 0 && (
                <span className="rounded-full bg-wrong px-2 py-0.5 text-[11px] font-bold text-white">
                  {openReportsCount} reports
                </span>
              )}
            </p>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Manage users, categories, questions, uploads, reports &amp; backup.
            </p>
          </div>
          <span className="rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white">
            Open
          </span>
        </Link>
      )}

      {/* Logout */}
      <button
        type="button"
        onClick={logout}
        className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-900"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Logout
      </button>
    </div>
  );
}
