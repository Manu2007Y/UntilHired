"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Eye, EyeOff, Printer, RefreshCw, Trash2 } from "lucide-react";
import { toggleBookmarkAction } from "@/app/actions/practice";
import {
  getBookmarkedQuestionsAction,
  type SavedQuestionDTO,
} from "@/app/actions/stats";
import { cn } from "@/lib/utils";

export default function SavedQuestionsPage() {
  const [items, setItems] = useState<SavedQuestionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const loadSaved = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getBookmarkedQuestionsAction();
    if (!res.ok) {
      setError(res.error);
    } else {
      setItems(res.items);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleRemove = async (questionId: string) => {
    setItems((prev) => prev.filter((item) => item.questionId !== questionId));
    await toggleBookmarkAction(questionId, false);
  };

  const handlePrint = () => {
    // Reveal all answers before printing so offline PDF/print includes explanations
    const allRevealed: Record<string, boolean> = {};
    for (const item of items) allRevealed[item.questionId] = true;
    setRevealedIds(allRevealed);
    setTimeout(() => window.print(), 100);
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Saved Questions
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Bookmarked questions for quick revision.
          </p>
        </div>

        {items.length > 0 && !loading && !error && (
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 print:hidden dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print / PDF
          </button>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            {error}
          </p>
          <button
            type="button"
            onClick={loadSaved}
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
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
          <Bookmark
            className="mx-auto h-10 w-10 text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-bold text-slate-900 dark:text-slate-50">
            No saved questions yet
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tap &ldquo;Save&rdquo; on any question while practising to bookmark
            it here.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Go to Topics
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((q) => {
            const revealed = Boolean(revealedIds[q.questionId]);
            return (
              <div
                key={q.questionId}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary dark:bg-indigo-950/60 dark:text-indigo-300">
                      {q.categoryNameEn}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {q.subcategoryLabel}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(q.questionId)}
                    aria-label="Remove bookmark"
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-wrong print:hidden dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <p
                  className={cn(
                    "whitespace-pre-line text-sm font-semibold text-slate-900 dark:text-slate-50",
                    q.language === "te" && "telugu-text text-[15px]"
                  )}
                >
                  {q.text}
                </p>

                <div className="mt-2.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {(["A", "B", "C", "D"] as const).map((k) => (
                    <p
                      key={k}
                      className={cn(
                        "rounded-lg px-2.5 py-1.5",
                        q.language === "te" && "telugu-text text-sm",
                        revealed &&
                          q.answer === k &&
                          "bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                      )}
                    >
                      <strong className="mr-1.5">{k}.</strong>
                      {q.options[k]}
                    </p>
                  ))}
                </div>

                <div className="mt-3 print:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => ({
                        ...prev,
                        [q.questionId]: !prev[q.questionId],
                      }))
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {revealed ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide Answer
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Show Answer
                      </>
                    )}
                  </button>
                </div>

                {revealed && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-50">
                      Answer: {q.answer} • Explanation:
                    </p>
                    <p
                      className={cn(
                        "mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-300",
                        q.language === "te" && "telugu-text text-sm"
                      )}
                    >
                      {q.explanation}
                    </p>
                    {q.sourceLine && (
                      <p
                        className={cn(
                          "mt-1.5 border-t border-emerald-200/70 pt-1.5 text-[11px] text-slate-500 dark:border-emerald-900/60 dark:text-slate-400",
                          q.language === "te" && "telugu-text"
                        )}
                      >
                        From the PDF: {q.sourceLine}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
