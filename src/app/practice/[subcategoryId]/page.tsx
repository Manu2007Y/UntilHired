"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  RefreshCw,
  RotateCcw,
  X,
} from "lucide-react";
import {
  getPracticeSetAction,
  reportQuestionAction,
  resetPracticeSetAction,
  submitAnswerAction,
  toggleBookmarkAction,
} from "@/app/actions/practice";
import { useApp } from "@/context/app-context";
import type { OptionKey } from "@/types";
import type { PracticeQuestionDTO } from "@/types/practice";
import { cn } from "@/lib/utils";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export default function PracticePage({
  params,
}: {
  params: Promise<{ subcategoryId: string }>;
}) {
  const { subcategoryId } = use(params);
  const { language, applyHeaderStats, practiceCache, setPracticeCacheEntry } =
    useApp();

  const cacheKey = `${subcategoryId}-${language}`;
  const cachedSet = practiceCache[cacheKey];

  const [subcategory, setSubcategory] = useState<{
    id: string;
    category_id: string;
    name: string;
    month: number | null;
    year: number | null;
  } | null>(cachedSet?.subcategory ?? null);
  const [category, setCategory] = useState<{
    id: string;
    slug: string;
    name_te: string;
    name_en: string;
  } | null>(cachedSet?.category ?? null);
  const [questions, setQuestions] = useState<PracticeQuestionDTO[]>(
    cachedSet?.questions ?? []
  );
  const [reportedIds, setReportedIds] = useState<string[]>(
    cachedSet?.reportedIds ?? []
  );
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(
    cachedSet?.bookmarkedIds ?? []
  );
  const [loading, setLoading] = useState(!cachedSet);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(() => {
    if (!cachedSet) return 0;
    const idx = cachedSet.questions.findIndex((q) => !q.answered);
    return idx === -1 ? 0 : idx;
  });
  const [submitting, setSubmitting] = useState(false);
  const [pendingOption, setPendingOption] = useState<OptionKey | null>(null);
  const submittingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [saveError, setSaveError] = useState<{
    questionId: string;
    chosen: OptionKey;
  } | null>(null);

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportNote, setReportNote] = useState("");
  const [reportSentToast, setReportSentToast] = useState(false);

  const loadSet = useCallback(
    async (opts?: { forceFresh?: boolean }) => {
      if (!cachedSet || opts?.forceFresh) {
        setLoading(true);
      }
      setLoadError(null);
      const res = await getPracticeSetAction(subcategoryId, language);
      if (!res.ok) {
        if (!cachedSet || opts?.forceFresh) {
          setLoadError(res.error);
        }
        setLoading(false);
        return;
      }

      setSubcategory(res.subcategory);
      setCategory(res.category);
      setQuestions(res.questions);
      setReportedIds(res.reportedIds);
      setBookmarkedIds(res.bookmarkedIds);
      setSaveError(null);

      setPracticeCacheEntry(cacheKey, {
        subcategory: res.subcategory,
        category: res.category,
        questions: res.questions,
        reportedIds: res.reportedIds,
        bookmarkedIds: res.bookmarkedIds,
      });

      if (!cachedSet || opts?.forceFresh) {
        const firstUnanswered = res.questions.findIndex((q) => !q.answered);
        setCurrentIndex(firstUnanswered === -1 ? 0 : firstUnanswered);
      }
      setLoading(false);
    },
    [subcategoryId, language, cacheKey, cachedSet, setPracticeCacheEntry]
  );

  useEffect(() => {
    loadSet();
  }, [loadSet]);

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 pt-4 md:max-w-4xl md:px-0 md:pt-0">
        <div className="h-16 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        <div className="mt-4 h-72 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  if (loadError || !subcategory || !category) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 text-center">
        <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
          {loadError ?? "Practice set not found."}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => loadSet({ forceFresh: true })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => Boolean(q.answered)).length;
  const progressPct =
    questions.length > 0
      ? Math.round((answeredCount / questions.length) * 100)
      : 0;

  const currentAnswered = currentQuestion?.answered;

  const submitAttempt = async (questionId: string, chosen: OptionKey) => {
    if (submittingRef.current || submitting) return;
    submittingRef.current = true;
    setSubmitting(true);
    setPendingOption(chosen);
    setSaveError(null);

    try {
      const res = await submitAnswerAction(questionId, chosen);
      if (!res.ok) {
        setSaveError({ questionId, chosen });
        return;
      }

      setQuestions((prev) => {
        const updated = prev.map((q) =>
          q.id === questionId ? { ...q, answered: res.detail } : q
        );
        if (subcategory) {
          setPracticeCacheEntry(cacheKey, {
            subcategory,
            category,
            questions: updated,
            reportedIds,
            bookmarkedIds,
          });
        }
        return updated;
      });
      applyHeaderStats(res.todayCount, res.streakDays);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setPendingOption(null);
    }
  };

  const handleOptionTap = (key: OptionKey) => {
    if (!currentQuestion || currentAnswered || submitting) return;
    submitAttempt(currentQuestion.id, key);
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    const res = await resetPracticeSetAction(subcategoryId, language);
    setResetting(false);
    if (res.ok) {
      setShowResetModal(false);
      setPracticeCacheEntry(cacheKey, null);
      await loadSet({ forceFresh: true });
    }
  };

  const handleToggleBookmark = async () => {
    if (!currentQuestion) return;
    const isSaved = bookmarkedIds.includes(currentQuestion.id);
    const nextSaved = !isSaved;
    setBookmarkedIds((prev) =>
      nextSaved
        ? [...prev, currentQuestion.id]
        : prev.filter((id) => id !== currentQuestion.id)
    );
    await toggleBookmarkAction(currentQuestion.id, nextSaved);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) {
      touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 55 || Math.abs(dy) > 40) return;

    if (dx < 0 && currentIndex < questions.length - 1) {
      setSaveError(null);
      setCurrentIndex((i) => i + 1);
    } else if (dx > 0 && currentIndex > 0) {
      setSaveError(null);
      setCurrentIndex((i) => i - 1);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion) return;
    const res = await reportQuestionAction(currentQuestion.id, reportNote);
    if (res.ok) {
      setReportedIds((prev) =>
        prev.includes(currentQuestion.id) ? prev : [...prev, currentQuestion.id]
      );
      setReportNote("");
      setShowReportModal(false);
      setReportSentToast(true);
      setTimeout(() => setReportSentToast(false), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-md md:max-w-4xl">
      {/* Practice Top Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md md:static md:mb-5 md:rounded-2xl md:border md:bg-white dark:border-slate-800 dark:bg-[#0F172A]/95">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={`/category/${subcategory.year ?? 2026}/${category.slug}`}
              aria-label="Back to months"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>

            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                {category.name_en} &gt; {subcategory.name.slice(0, 3)}{" "}
                {subcategory.year ?? ""}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                {questions.length > 0
                  ? `Question ${currentIndex + 1} of ${questions.length}`
                  : `${subcategory.name} ${subcategory.year ?? ""}`}
              </p>
            </div>
          </div>
        </div>

        {questions.length > 0 && (
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </header>

      {/* Empty State */}
      {questions.length === 0 ? (
        <div className="mx-4 mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm md:mx-0 dark:border-slate-800 dark:bg-[#0F172A]">
          <p className="text-base font-bold text-slate-900 dark:text-slate-50">
            0 questions · Coming soon
          </p>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            No {language === "te" ? "Telugu" : "English"} questions are uploaded
            for {subcategory.name} {subcategory.year ?? ""} yet.
          </p>
          <Link
            href={`/category/${subcategory.year ?? 2026}/${category.slug}`}
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Back to Months
          </Link>
        </div>
      ) : (
        <div className="px-4 pt-4 md:px-0 md:pt-0">
          {reportSentToast && (
            <div
              role="status"
              className="mb-3 rounded-xl border border-indigo-200 bg-primary-soft px-3.5 py-2 text-xs font-semibold text-primary dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              Question reported to admin. Thank you!
            </div>
          )}

          {saveError && saveError.questionId === currentQuestion.id && (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Not saved, tap to retry
              </span>
              <button
                type="button"
                disabled={submitting}
                onClick={() =>
                  submitAttempt(saveError.questionId, saveError.chosen)
                }
                className="min-h-[34px] rounded-lg bg-wrong px-3 py-1 text-xs font-semibold text-white"
              >
                Retry
              </button>
            </div>
          )}

          {/* Question Card (supports horizontal swipe on mobile) */}
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6 dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <p
              className={cn(
                "whitespace-pre-line text-[17px] font-semibold leading-relaxed text-slate-900 dark:text-slate-50",
                language === "te" && "telugu-text"
              )}
            >
              <span className="mr-1.5 text-primary dark:text-indigo-400">
                Q{currentIndex + 1}.
              </span>
              {currentQuestion.text}
            </p>

            {/* 4 Options */}
            <div className="mt-4 space-y-2.5">
              {OPTION_KEYS.map((key) => {
                const isChosen = currentAnswered?.chosen === key;
                const isCorrectOption = currentAnswered?.answer === key;
                const showResult = Boolean(currentAnswered);
                const isPending = !showResult && submitting && pendingOption === key;

                const isGreen = showResult && isCorrectOption;
                const isRed = showResult && isChosen && !isCorrectOption;

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={showResult || submitting}
                    onClick={() => handleOptionTap(key)}
                    className={cn(
                      "flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                      !showResult &&
                        !isPending &&
                        "border-slate-200 bg-slate-50/70 hover:border-primary/50 hover:bg-primary-soft/40 active:bg-primary-soft/60 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-indigo-500/50",
                      isPending &&
                        "border-primary bg-primary-soft/70 ring-2 ring-primary/30 dark:border-indigo-400 dark:bg-indigo-950/60",
                      isGreen &&
                        "border-correct bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/40 dark:text-emerald-100",
                      isRed &&
                        "border-wrong bg-red-50 text-red-950 dark:border-red-500/70 dark:bg-red-950/40 dark:text-red-100",
                      showResult &&
                        !isGreen &&
                        !isRed &&
                        "border-slate-200/70 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900/30"
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                          isGreen
                            ? "bg-correct text-white"
                            : isRed
                              ? "bg-wrong text-white"
                              : "bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                        )}
                      >
                        {key}
                      </span>
                      <span
                        className={cn(
                          "break-words text-[15px] font-medium leading-snug",
                          language === "te" && "telugu-text"
                        )}
                      >
                        {currentQuestion.options[key]}
                      </span>
                    </div>

                    {isGreen && (
                      <Check
                        className="h-5 w-5 shrink-0 text-correct"
                        aria-label="Correct option"
                      />
                    )}
                    {isRed && (
                      <X
                        className="h-5 w-5 shrink-0 text-wrong"
                        aria-label="Wrong option"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Explanation Card (<250ms reveal) */}
            <AnimatePresence>
              {currentAnswered && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={cn(
                    "mt-4 rounded-xl border p-4",
                    currentAnswered.isCorrect
                      ? "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                      : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70"
                  )}
                >
                  <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-50">
                    <Check
                      className="h-4 w-4 text-correct"
                      aria-hidden="true"
                    />
                    <span>
                      Correct Answer: {currentAnswered.answer} • Explanation:
                    </span>
                  </p>
                  <p
                    className={cn(
                      "mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300",
                      language === "te" && "telugu-text text-[15px]"
                    )}
                  >
                    {currentAnswered.explanation}
                  </p>
                  {currentAnswered.sourceLine && (
                    <p
                      className={cn(
                        "mt-2 border-t border-slate-200/80 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400",
                        language === "te" && "telugu-text"
                      )}
                    >
                      From the PDF: {currentAnswered.sourceLine}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Previous / Next */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => {
                  setSaveError(null);
                  setCurrentIndex((i) => Math.max(0, i - 1));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>

              <button
                type="button"
                disabled={currentIndex === questions.length - 1}
                onClick={() => {
                  setSaveError(null);
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
                }}
                className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Number Grid + Report / Reset */}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex flex-wrap gap-2">
              {questions.map((q, idx) => {
                const ans = q.answered;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setSaveError(null);
                      setCurrentIndex(idx);
                    }}
                    className={cn(
                      "flex h-10 min-w-[40px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-bold transition-colors",
                      isCurrent
                        ? "border-primary bg-primary text-white"
                        : ans
                          ? ans.isCorrect
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                    )}
                  >
                    <span>{idx + 1}</span>
                    {ans &&
                      !isCurrent &&
                      (ans.isCorrect ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <X className="h-3 w-3" aria-hidden="true" />
                      ))}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-center gap-5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleToggleBookmark}
                className={cn(
                  "inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold transition-colors",
                  bookmarkedIds.includes(currentQuestion.id)
                    ? "text-primary dark:text-indigo-400"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <Bookmark
                  className={cn(
                    "h-3.5 w-3.5",
                    bookmarkedIds.includes(currentQuestion.id) && "fill-current"
                  )}
                  aria-hidden="true"
                />
                {bookmarkedIds.includes(currentQuestion.id) ? "Saved" : "Save"}
              </button>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {reportedIds.includes(currentQuestion.id)
                  ? "Reported"
                  : "Report"}
              </button>

              <span className="text-slate-300 dark:text-slate-700">•</span>

              <button
                type="button"
                onClick={() => setShowResetModal(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#0F172A]">
            <h2
              id="reset-dialog-title"
              className="text-base font-bold text-slate-900 dark:text-slate-50"
            >
              Reset this practice set?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This clears the answers shown for {subcategory.name}{" "}
              {subcategory.year ?? ""} (
              {language === "te" ? "Telugu" : "English"}). Your history,
              leaderboard, and streak are not changed.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={resetting}
                onClick={() => setShowResetModal(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmReset}
                className="min-h-[44px] rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {resetting ? "Resetting..." : "Reset Answers"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Question Modal */}
      {showReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#0F172A]"
          >
            <h2
              id="report-dialog-title"
              className="text-base font-bold text-slate-900 dark:text-slate-50"
            >
              Report Question
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Send this question to the admin list if there is a typo or wrong
              answer.
            </p>
            <textarea
              rows={3}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              placeholder="Optional note (e.g., typo in option B)..."
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
            />
            <div className="mt-4 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Send Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
