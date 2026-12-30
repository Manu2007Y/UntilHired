"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, RefreshCw, X } from "lucide-react";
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

export default function WrongAnswersPage() {
  const { refreshStats } = useApp();
  const [items, setItems] = useState<WrongAnswerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retryFeedback, setRetryFeedback] = useState<{
    questionId: string;
    chosen: OptionKey;
    isCorrect: boolean;
  } | null>(null);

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

  const handleRetryOption = async (q: WrongAnswerDTO, key: OptionKey) => {
    if (submitting) return;
    setSubmitting(true);
    const res = await retryWrongAnswerAction(q.questionId, key);
    setSubmitting(false);

    if (!res.ok) return;

    setRetryFeedback({
      questionId: q.questionId,
      chosen: key,
      isCorrect: res.isCorrect,
    });
    void refreshStats();

    if (res.isCorrect) {
      setTimeout(() => {
        setItems((prev) => prev.filter((item) => item.questionId !== q.questionId));
        setRetryingId(null);
        setRetryFeedback(null);
      }, 650);
    } else {
      setItems((prev) =>
        prev.map((item) =>
          item.questionId === q.questionId
            ? { ...item, lastChosen: key }
            : item
        )
      );
    }
  };

  // Group by category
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

  const groups = Array.from(groupsMap.values()).sort(
    (a, b) => a.categorySortOrder - b.categorySortOrder
  );

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      <div className="mb-5">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Wrong Answers
        </h1>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Review and retry your mistakes. A correct answer removes it.
        </p>
      </div>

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
      ) : groups.length === 0 ? (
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
          {groups.map((group) => {
            const visual =
              CATEGORIES.find((c) => c.id === group.categorySlug) ??
              CATEGORIES[(group.categorySortOrder - 1) % CATEGORIES.length] ??
              CATEGORIES[0];

            return (
              <section
                key={group.categoryId}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div className="flex items-center gap-3">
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
                              const isGreen = isPicked && feedback?.isCorrect;
                              const isRed = isPicked && !feedback?.isCorrect;

                              return (
                                <button
                                  key={key}
                                  type="button"
                                  disabled={submitting}
                                  onClick={() => handleRetryOption(q, key)}
                                  className={cn(
                                    "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors",
                                    !isPicked &&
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
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
