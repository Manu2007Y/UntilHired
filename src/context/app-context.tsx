"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  loginAction,
  logoutAction,
  updatePreferredLanguageAction,
} from "@/app/actions/auth";
import { getUserHeaderStatsAction } from "@/app/actions/stats";
import {
  INITIAL_SAMPLE_ATTEMPTS,
  SAMPLE_QUESTIONS,
} from "@/data/sample-data";
import type {
  AttemptRecord,
  Language,
  LeaderboardEntry,
  OptionKey,
  SampleUser,
} from "@/types";
import type {
  LastPractisedInfo,
  PracticeQuestionDTO,
  PublicCategory,
  PublicSubcategory,
} from "@/types/practice";

export type ThemePreference = "light" | "dark";

export interface HomeBundleCache {
  key: string;
  years: number[];
  categories: PublicCategory[];
  subcategoriesByCatId?: Record<string, PublicSubcategory[]>;
  lastPractised?: LastPractisedInfo | null;
  openReportsCount?: number;
  leaderboard: LeaderboardEntry[];
  wrongCount: number;
}

export interface PracticeSetCache {
  subcategory: {
    id: string;
    category_id: string;
    name: string;
    month: number | null;
    year: number | null;
  };
  category: {
    id: string;
    slug: string;
    name_te: string;
    name_en: string;
  } | null;
  questions: PracticeQuestionDTO[];
  reportedIds: string[];
  bookmarkedIds: string[];
}

interface AppContextValue {
  user: SampleUser | null;
  login: (username: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;

  language: Language;
  setLanguage: (lang: Language) => void;

  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemePreference) => void;

  selectedYear: number;
  setSelectedYear: (year: number) => void;

  homeCache: HomeBundleCache | null;
  setHomeCache: (cache: HomeBundleCache | null) => void;
  practiceCache: Record<string, PracticeSetCache>;
  setPracticeCacheEntry: (key: string, entry: PracticeSetCache | null) => void;
  openReportsCount: number;
  setOpenReportsCount: (count: number) => void;

  // Displayed answers in practice (cleared on Reset for that subcategory + language)
  displayedAttempts: Record<string, AttemptRecord>;
  // Latest attempt per question (used for Wrong Answers; persists across Reset)
  latestAttempts: Record<string, AttemptRecord>;
  recordAnswer: (questionId: string, chosen: OptionKey) => AttemptRecord | null;
  resetSubcategory: (subcategoryId: string, lang: Language) => void;

  todayCount: number;
  streakDays: number;
  applyHeaderStats: (today?: number, streak?: number) => void;
  refreshStats: () => Promise<void>;
  reportedIds: string[];
  reportQuestion: (questionId: string, note: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: SampleUser | null;
}) {
  const [user, setUser] = useState<SampleUser | null>(initialUser);
  const [language, setLanguageState] = useState<Language>(
    initialUser?.preferredLanguage ?? "te"
  );
  const [theme, setThemeState] = useState<ThemePreference>("light");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [homeCache, setHomeCache] = useState<HomeBundleCache | null>(null);
  const [practiceCache, setPracticeCache] = useState<
    Record<string, PracticeSetCache>
  >({});
  const [openReportsCount, setOpenReportsCount] = useState<number>(0);

  const [displayedAttempts, setDisplayedAttempts] = useState<
    Record<string, AttemptRecord>
  >(INITIAL_SAMPLE_ATTEMPTS);
  const [latestAttempts, setLatestAttempts] = useState<
    Record<string, AttemptRecord>
  >(INITIAL_SAMPLE_ATTEMPTS);
  const [todayCount, setTodayCount] = useState<number>(0);
  const [streakDays, setStreakDays] = useState<number>(0);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  const applyHeaderStats = (today?: number, streak?: number) => {
    if (typeof today === "number") setTodayCount(today);
    if (typeof streak === "number") setStreakDays(streak);
  };

  const refreshStats = async () => {
    const res = await getUserHeaderStatsAction();
    if (res.ok) {
      setTodayCount(res.todayCount);
      setStreakDays(res.streakDays);
    }
  };

  const setPracticeCacheEntry = (
    key: string,
    entry: PracticeSetCache | null
  ) => {
    setPracticeCache((prev) => {
      if (!entry) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: entry };
    });
  };

  useEffect(() => {
    if (user) {
      setLanguageState(user.preferredLanguage ?? "te");
    } else {
      setTodayCount(0);
      setStreakDays(0);
      setHomeCache(null);
      setPracticeCache({});
      setOpenReportsCount(0);
    }
  }, [user]);

  // Load persisted theme preference (light is default)
  useEffect(() => {
    const saved = window.localStorage.getItem("uh_theme");
    if (saved === "light" || saved === "dark") {
      setThemeState(saved);
    } else {
      setThemeState("light");
    }
  }, []);

  // Apply light/dark class on <html>
  useEffect(() => {
    setResolvedTheme(theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const setTheme = (next: ThemePreference) => {
    setThemeState(next);
    window.localStorage.setItem("uh_theme", next);
  };

  const setLanguage = (next: Language) => {
    setLanguageState(next);
    setUser((prev) => (prev ? { ...prev, preferredLanguage: next } : prev));
    void updatePreferredLanguageAction(next);
  };

  const login = async (
    rawUsername: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const res = await loginAction(rawUsername);
    if (res.ok && res.user) {
      setLanguageState(res.user.preferredLanguage ?? "te");
      setUser(res.user);
      return { ok: true };
    }
    return { ok: false, error: res.error ?? "Username does not exist" };
  };

  const logout = async () => {
    await logoutAction();
    setUser(null);
  };

  const recordAnswer = (
    questionId: string,
    chosen: OptionKey
  ): AttemptRecord | null => {
    const q = SAMPLE_QUESTIONS.find((item) => item.id === questionId);
    if (!q) return null;

    const record: AttemptRecord = {
      questionId,
      chosen,
      isCorrect: q.answer === chosen,
      timestamp: Date.now(),
    };

    setDisplayedAttempts((prev) => {
      if (prev[questionId]) return prev;
      return { ...prev, [questionId]: record };
    });

    setLatestAttempts((prev) => ({ ...prev, [questionId]: record }));
    setTodayCount((prev) => Math.min(prev + 1, 10));
    return record;
  };

  const resetSubcategory = (subcategoryId: string, lang: Language) => {
    const idsToClear = new Set(
      SAMPLE_QUESTIONS.filter(
        (q) => q.subcategoryId === subcategoryId && q.language === lang
      ).map((q) => q.id)
    );
    setDisplayedAttempts((prev) => {
      const next: Record<string, AttemptRecord> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!idsToClear.has(k)) next[k] = v;
      }
      return next;
    });
  };

  const reportQuestion = (questionId: string, _note: string) => {
    setReportedIds((prev) =>
      prev.includes(questionId) ? prev : [...prev, questionId]
    );
  };

  return (
    <AppContext.Provider
      value={{
        user,
        login,
        logout,
        language,
        setLanguage,
        theme,
        resolvedTheme,
        setTheme,
        selectedYear,
        setSelectedYear,
        homeCache,
        setHomeCache,
        practiceCache,
        setPracticeCacheEntry,
        openReportsCount,
        setOpenReportsCount,
        displayedAttempts,
        latestAttempts,
        recordAnswer,
        resetSubcategory,
        todayCount,
        streakDays,
        applyHeaderStats,
        refreshStats,
        reportedIds,
        reportQuestion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
