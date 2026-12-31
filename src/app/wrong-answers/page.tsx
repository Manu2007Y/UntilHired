"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Play,
  Printer,
  RefreshCw,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/data/categories";
import {
  getWrongAnswersAction,
  retryWrongAnswerAction,
  type WrongAnswerDTO,
} from "@/app/actions/stats";
import { useApp } from "@/context/app-context";
import { CategoryIcon } from "@/components/ui/category-icon";
import type { OptionKey } from "@/types";
import { cn } from "@/lib/utils";

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

interface RetryFeedback {
  questionId: string;
  chosen: OptionKey;
  isCorrect: boolean;
  answer: OptionKey;
  explanation: string;
  sourceLine: string | null;
}

export default function WrongAnswersPage() {
  const { applyHeaderStats } = useApp();
  const [items, setItems] = useState<WrongAnswerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // List mode state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryFeedback, setRetryFeedback] = useState<RetryFeedback | null>(null);

  // Revise All focused mode state
  const [reviseQueue, setReviseQueue] = useState<WrongAnswerDTO[] | null>(null);
  const [reviseIndex, setReviseIndex] = useState(0);
  const [reviseFeedback, setReviseFeedback] = useState<RetryFeedback | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const loadWrong = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getWrongAnswersAction();
    if (!res.ok) {
      setError(res.error);
    } else {
      setItems(res.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadWrong();
  }, [loadWrong]);

  const submitRetry = async (
    q: WrongAnswerDTO,
    key: OptionKey,
    onResult: (fb: RetryFeedback) => void
  ) => {
    if (submittingRef.current || submitting) return;
    submittingRef.current = true;
    setSubmitting(true);

    try {
      const res = await retryWrongAnswerAction(q.questionId, key);
      if (!res.ok) return;

      applyHeaderStats(res.todayCount, res.streakDays);

      if (!res.isCorrect) {
        setItems((prev) =>
          prev.map((item) =>
            item.questionId === q.questionId
              ? { ...item, lastChosen: key }
              : item
          )
        );
      }

      onResult({
        questionId: q.questionId,
        chosen: key,
        isCorrect: res.isCorrect,
        answer: res.answer,
        explanation: res.explanation,
        sourceLine: res.sourceLine,
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleDismissCorrect = (questionId: string) => {
    setItems((prev) => prev.filter((item) => item.questionId !== questionId));
    setRetryingId(null);
    setRetryFeedback(null);
  };

  const startReviseAll = (list: WrongAnswerDTO[]) => {
    if (list.length === 0) return;
    setReviseQueue(list);
    setReviseIndex(0);
    setReviseFeedback(null);
  };

  const handleReviseNext = () => {
    if (!reviseQueue) return;
    const current = reviseQueue[reviseIndex];
    if (reviseFeedback?.isCorrect && current) {
      setItems((prev) =>
        prev.filter((item) => item.questionId !== current.questionId)
      );
    }
    if (reviseIndex + 1 < reviseQueue.length) {
      setReviseIndex((i) => i + 1);
      setReviseFeedback(null);
    } else {
      setReviseQueue(null);
      setReviseFeedback(null);
    }
  };

  const handleExitRevise = () => {
    if (reviseQueue && reviseFeedback?.isCorrect) {
      const current = reviseQueue[reviseIndex];
      if (current) {
        setItems((prev) =>
          prev.filter((item) => item.questionId !== current.questionId)
        );
      }
    }
    setReviseQueue(null);
    setReviseFeedback(null);
  };

  // Group all items by category
  const groupsMap = new Map<
    string,
    {
      categoryId: string;
      categoryNameEn: string;
      categorySlug: string;
      categorySortOrder: number;
      items: WrongAnswerDTO[];
    }
  >();

  for (const item of items) {
    const existing = groupsMap.get(item.categoryId);
    if (existing) {
      existing.items.push(item);
    } else {
      groupsMap.set(item.categoryId, {
        categoryId: item.categoryId,
        categoryNameEn: item.categoryNameEn,
        categorySlug: item.categorySlug,
        categorySortOrder: item.categorySortOrder,
        items: [item],
      });
    }
  }

  const allGroups = Array.from(groupsMap.values()).sort(
    (a, b) => a.categorySortOrder - b.categorySortOrder
  );

  const visibleGroups =
    selectedCategoryId === "all"
      ? allGroups
      : allGroups.filter((g) => g.categoryId === selectedCategoryId);

  const visibleItems = visibleGroups.flatMap((g) => g.items);

  // ---------------- REVISE ALL FOCUSED MODE ----------------
  if (reviseQueue && reviseQueue[reviseIndex]) {
    const q = reviseQueue[reviseIndex];
    const progressPct = Math.round(
      ((reviseIndex + (reviseFeedback?.isCorrect ? 1 : 0)) /
        reviseQueue.length) *
        100
    );

    return (
      <div className="mx-auto max-w-md px-4 pt-3 md:max-w-3xl md:px-0 md:pt-0">
        <header className="mb-4 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleExitRevise}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to List
            </button>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Revise {reviseIndex + 1} of {reviseQueue.length}
            </p>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-6 dark:border-slate-800 dark:bg-[#0F172A]">
          <div className="mb-2.5 flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary dark:bg-indigo-950/60 dark:text-indigo-300">
              {q.categoryNameEn}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {q.subcategoryLabel}
            </span>
          </div>

          <p
            className={cn(
              "whitespace-pre-line text-[17px] font-semibold leading-relaxed text-slate-900 dark:text-slate-50",
              q.language === "te" && "telugu-text"
            )}
          >
            {q.text}
          </p>

          <div className="mt-4 space-y-2.5">
            {OPTION_KEYS.map((key) => {
              const isPicked = reviseFeedback?.chosen === key;
              const isDone = Boolean(reviseFeedback?.isCorrect);
              const isGreen =
                (isDone && reviseFeedback?.answer === key) ||
                (isPicked && Boolean(reviseFeedback?.isCorrect));
              const isRed = isPicked && reviseFeedback?.isCorrect === false;

              return (
                <button
                  key={key}
                  type="button"
                  disabled={submitting || isDone}
                  onClick={() =>
                    submitRetry(q, key, (fb) => setReviseFeedback(fb))
                  }
                  className={cn(
                    "flex min-h-[50px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors",
                    !isGreen &&
                      !isRed &&
                      "border-slate-200 bg-slate-50/70 hover:border-primary/50 dark:border-slate-800 dark:bg-slate-900/60",
                    isGreen &&
                      "border-correct bg-emerald-50 text-emerald-950 dark:border-emerald-500/70 dark:bg-emerald-950/40 dark:text-emerald-100",
                    isRed &&
                      "border-wrong bg-red-50 text-red-950 dark:border-red-500/70 dark:bg-red-950/40 dark:text-red-100"
                  )}
                >
                  <span
                    className={cn(
                      "text-[15px] font-medium leading-snug",
                      q.language === "te" && "telugu-text"
                    )}
                  >
                    <strong className="mr-1.5">{key}.</strong>
                    {q.options[key]}
                  </span>
                  {isGreen && (
                    <Check
                      className="h-5 w-5 shrink-0 text-correct"
                      aria-hidden="true"
                    />
                  )}
                  {isRed && (
                    <X
                      className="h-5 w-5 shrink-0 text-wrong"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {reviseFeedback && !reviseFeedback.isCorrect && (
            <p className="mt-3 text-xs font-semibold text-wrong">
              Not quite — try another option.
            </p>
          )}

          {reviseFeedback?.isCorrect && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-50">
                <Check className="h-4 w-4 text-correct" aria-hidden="true" />
                <span>
                  Correct Answer: {reviseFeedback.answer} • Explanation:
                </span>
              </p>
              <p
                className={cn(
                  "mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300",
                  q.language === "te" && "telugu-text text-[15px]"
                )}
              >
                {reviseFeedback.explanation}
              </p>
              {reviseFeedback.sourceLine && (
                <p
                  className={cn(
                    "mt-2 border-t border-emerald-200/70 pt-2 text-xs text-slate-500 dark:border-emerald-900/60 dark:text-slate-400",
                    q.language === "te" && "telugu-text"
                  )}
                >
                  From the PDF: {reviseFeedback.sourceLine}
                </p>
              )}

              <button
                type="button"
                onClick={handleReviseNext}
                className="mt-4 min-h-[44px] w-full rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                {reviseIndex + 1 < reviseQueue.length
                  ? "Next Question"
                  : "Finish Revision"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------------- LIST MODE ----------------
  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Wrong Answers
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Review and retry your mistakes. A correct answer removes it.
          </p>
        </div>

        {visibleItems.length > 0 && !loading && !error && (
          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Print
            </button>
            <button
              type="button"
              onClick={() => startReviseAll(visibleItems)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-primary-hover"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Revise All ({visibleItems.length})
            </button>
          </div>
        )}
      </div>

      {/* Category Filter Chips */}
      {allGroups.length > 1 && !loading && !error && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategoryId("all")}
            className={cn(
              "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
              selectedCategoryId === "all"
                ? "border-primary bg-primary text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300"
            )}
          >
            All ({items.length})
          </button>
          {allGroups.map((g) => (
            <button
              key={g.categoryId}
              type="button"
              onClick={() => setSelectedCategoryId(g.categoryId)}
              className={cn(
                "min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                selectedCategoryId === g.categoryId
                  ? "border-primary bg-primary text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300"
              )}
            >
              {g.categoryNameEn} ({g.items.length})
            </button>
          ))}
        </div>
      )}

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            {error}
          </p>
          <button
            type="button"
            onClick={loadWrong}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          <div className="h-36 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
          <div className="h-36 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        </div>
      ) : visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
          <CheckCircle2
            className="mx-auto h-10 w-10 text-correct"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-slate-50">
            No wrong answers right now!
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Any question you miss while practising will appear here for quick
            revision.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Go to Topics
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleGroups.map((group) => {
            const visual =
              CATEGORIES.find((c) => c.id === group.categorySlug) ??
              CATEGORIES[(group.categorySortOrder - 1) % CATEGORIES.length] ??
              CATEGORIES[0];
            const isCollapsed = Boolean(collapsedCats[group.categoryId]);

            return (
              <section
                key={group.categoryId}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedCats((prev) => ({
                      ...prev,
                      [group.categoryId]: !prev[group.categoryId],
                    }))
                  }
                  aria-expanded={!isCollapsed}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                        visual.theme.iconBg,
                        visual.theme.iconText
                      )}
                    >
                      <CategoryIcon
                        name={visual.iconName}
                        className="h-5 w-5"
                      />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                        {group.categoryNameEn}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {group.items.length}{" "}
                        {group.items.length === 1 ? "question" : "questions"}
                      </p>
                    </div>
                  </div>
                  {isCollapsed ? (
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {!isCollapsed && (
                  <div className="mt-3 space-y-3">
                    {group.items.map((q) => {
                      const isRetrying = retryingId === q.questionId;
                      const feedback =
                        retryFeedback?.questionId === q.questionId
                          ? retryFeedback
                          : null;

                      return (
                        <div
                          key={q.questionId}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {q.subcategoryLabel}
                            </span>
                          </div>

                          <p
                            className={cn(
                              "whitespace-pre-line text-sm font-semibold text-slate-900 dark:text-slate-100",
                              q.language === "te" && "telugu-text text-[15px]"
                            )}
                          >
                            {q.text}
                          </p>

                          {!isRetrying ? (
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                Last chosen:{" "}
                                <strong className="text-wrong">
                                  {q.lastChosen}
                                </strong>
                              </span>

                              <button
                                type="button"
                                onClick={() => {
                                  setRetryingId(q.questionId);
                                  setRetryFeedback(null);
                                }}
                                className="min-h-[38px] rounded-xl bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
                              >
                                Retry now
                              </button>
                            </div>
                          ) : (
                            <div className="mt-3 space-y-2">
                              {OPTION_KEYS.map((key) => {
                                const isPicked = feedback?.chosen === key;
                                const isDone = Boolean(feedback?.isCorrect);
                                const isGreen =
                                  (isDone && feedback?.answer === key) ||
                                  (isPicked && Boolean(feedback?.isCorrect));
                                const isRed =
                                  isPicked && feedback?.isCorrect === false;

                                return (
                                  <button
                                    key={key}
                                    type="button"
                                    disabled={submitting || isDone}
                                    onClick={() =>
                                      submitRetry(q, key, (fb) =>
                                        setRetryFeedback(fb)
                                      )
                                    }
                                    className={cn(
                                      "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors",
                                      !isGreen &&
                                        !isRed &&
                                        "border-slate-200 bg-white hover:border-primary/50 dark:border-slate-700 dark:bg-slate-900",
                                      isGreen &&
                                        "border-correct bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100",
                                      isRed &&
                                        "border-wrong bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950/50 dark:text-red-100"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        q.language === "te" &&
                                          "telugu-text text-sm"
                                      )}
                                    >
                                      <strong className="mr-1.5">{key}.</strong>
                                      {q.options[key]}
                                    </span>
                                    {isGreen && (
                                      <Check
                                        className="h-4 w-4 shrink-0 text-correct"
                                        aria-hidden="true"
                                      />
                                    )}
                                    {isRed && (
                                      <X
                                        className="h-4 w-4 shrink-0 text-wrong"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>
                                );
                              })}

                              {feedback && !feedback.isCorrect && (
                                <p className="text-xs font-semibold text-wrong">
                                  Not quite — try another option.
                                </p>
                              )}

                              {feedback?.isCorrect && (
                                <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                                  <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                                    Correct Answer: {feedback.answer} •
                                    Explanation:
                                  </p>
                                  <p
                                    className={cn(
                                      "mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-300",
                                      q.language === "te" &&
                                        "telugu-text text-sm"
                                    )}
                                  >
                                    {feedback.explanation}
                                  </p>
                                  {feedback.sourceLine && (
                                    <p
                                      className={cn(
                                        "mt-1.5 border-t border-emerald-200/70 pt-1.5 text-[11px] text-slate-500 dark:border-emerald-900/60 dark:text-slate-400",
                                        q.language === "te" && "telugu-text"
                                      )}
                                    >
                                      From the PDF: {feedback.sourceLine}
                                    </p>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDismissCorrect(q.questionId)
                                    }
                                    className="mt-2.5 min-h-[38px] rounded-xl bg-correct px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                                  >
                                    Got it, remove
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
