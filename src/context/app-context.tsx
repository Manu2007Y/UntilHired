"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  INITIAL_SAMPLE_ATTEMPTS,
  SAMPLE_QUESTIONS,
  SAMPLE_USERS,
} from "@/data/sample-data";
import type {
  AttemptRecord,
  Language,
  OptionKey,
  SampleUser,
} from "@/types";

export type ThemePreference = "light" | "dark" | "system";

interface AppContextValue {
  user: SampleUser | null;
  login: (username: string) => { ok: boolean; error?: string };
  logout: () => void;

  language: Language;
  setLanguage: (lang: Language) => void;

  theme: ThemePreference;
  resolvedTheme: "light" | "dark";
  setTheme: (theme: ThemePreference) => void;

  selectedYear: number;
  setSelectedYear: (year: number) => void;

  // Displayed answers in practice (cleared on Reset for that subcategory + language)
  displayedAttempts: Record<string, AttemptRecord>;
  // Latest attempt per question (used for Wrong Answers; persists across Reset)
  latestAttempts: Record<string, AttemptRecord>;
  recordAnswer: (questionId: string, chosen: OptionKey) => AttemptRecord | null;
  resetSubcategory: (subcategoryId: string, lang: Language) => void;

  todayCount: number;
  streakDays: number;
  reportedIds: string[];
  reportQuestion: (questionId: string, note: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SampleUser | null>(SAMPLE_USERS[0]);
  const [language, setLanguage] = useState<Language>("en");
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const [displayedAttempts, setDisplayedAttempts] = useState<
    Record<string, AttemptRecord>
  >(INITIAL_SAMPLE_ATTEMPTS);
  const [latestAttempts, setLatestAttempts] = useState<
    Record<string, AttemptRecord>
  >(INITIAL_SAMPLE_ATTEMPTS);
  const [todayCount, setTodayCount] = useState<number>(6);
  const [streakDays] = useState<number>(7);
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  // Load persisted theme preference
  useEffect(() => {
    const saved = window.localStorage.getItem("uh_theme") as ThemePreference | null;
    if (saved === "light" || saved === "dark" || saved === "system") {
      setThemeState(saved);
    }
  }, []);

  // Apply light/dark class on <html>
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const nextResolved: "light" | "dark" =
        theme === "system" ? (media.matches ? "dark" : "light") : theme;
      setResolvedTheme(nextResolved);
      document.documentElement.classList.toggle("dark", nextResolved === "dark");
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const setTheme = (next: ThemePreference) => {
    setThemeState(next);
    window.localStorage.setItem("uh_theme", next);
  };

  const login = (rawUsername: string): { ok: boolean; error?: string } => {
    const normalized = rawUsername.trim().toLowerCase();
    if (!normalized) {
      return { ok: false, error: "Please enter your username" };
    }
    const found = SAMPLE_USERS.find(
      (u) => u.username.toLowerCase() === normalized
    );
    if (!found) {
      return { ok: false, error: "Username does not exist" };
    }
    setUser(found);
    return { ok: true };
  };

  const logout = () => {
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
        displayedAttempts,
        latestAttempts,
        recordAnswer,
        resetSubcategory,
        todayCount,
        streakDays,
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
