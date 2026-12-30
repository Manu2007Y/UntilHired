"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Clock } from "lucide-react";
import { CATEGORIES } from "@/data/categories";
import { SAMPLE_QUESTIONS, SAMPLE_SUBCATEGORIES } from "@/data/sample-data";
import { useApp } from "@/context/app-context";
import { LanguageToggle } from "@/components/language-toggle";
import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/utils";

export default function CategoryMonthsPage({
  params,
}: {
  params: Promise<{ year: string; categoryId: string }>;
}) {
  const { year: yearParam, categoryId } = use(params);
  const year = Number(yearParam) || 2026;

  const { language, displayedAttempts } = useApp();
  const category = CATEGORIES.find((c) => c.id === categoryId);

  if (!category) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 text-center">
        <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
          Category not found.
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const months = SAMPLE_SUBCATEGORIES.filter(
    (s) => s.categoryId === category.id && s.year === year
  ).sort((a, b) => a.order - b.order);

  return (
    <div className="mx-auto max-w-md md:max-w-none">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur-md md:static md:mb-5 md:rounded-2xl md:border md:bg-white dark:border-slate-800 dark:bg-[#0F172A]/95">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="Back to Home"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>

            <div className="min-w-0">
              <p className="text-xs font-semibold text-primary dark:text-indigo-400">
                {year}
              </p>
              <h1 className="truncate text-base font-bold text-slate-900 dark:text-slate-50">
                {category.nameEn}
              </h1>
            </div>
          </div>

          <LanguageToggle compact />
        </div>
      </header>

      <div className="px-4 pt-4 md:px-0 md:pt-0">
        {/* Category Banner */}
        <div
          className={cn(
            "mb-4 flex items-center gap-3 rounded-2xl border p-4",
            category.theme.cardBg,
            category.theme.cardBorder
          )}
        >
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
              category.theme.iconBg,
              category.theme.iconText
            )}
          >
            <CategoryIcon name={category.iconName} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="telugu-text text-base font-semibold text-slate-900 dark:text-slate-50">
              {category.nameTe}
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {category.nameEn} • {year}
            </p>
          </div>
        </div>

        {/* Month List */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {months.map((sub) => {
            const subQuestions = SAMPLE_QUESTIONS.filter(
              (q) => q.subcategoryId === sub.id && q.language === language
            );
            const total = subQuestions.length;
            const solved = subQuestions.filter((q) =>
              Boolean(displayedAttempts[q.id])
            ).length;
            const pct = total > 0 ? Math.round((solved / total) * 100) : 0;

            if (total === 0) {
              return (
                <div
                  key={sub.id}
                  className="flex min-h-[68px] items-center justify-between rounded-2xl border border-slate-200/80 bg-white/60 px-4 py-3 opacity-75 dark:border-slate-800 dark:bg-slate-900/40"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {sub.name} {sub.year}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      0 questions · Coming soon
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={sub.id}
                href={`/practice/${sub.id}`}
                className="flex min-h-[72px] items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm transition-all hover:border-primary/40 hover:shadow-md dark:border-slate-800 dark:bg-[#0F172A]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                      {sub.name} {sub.year}
                    </p>
                    <span className="text-xs font-semibold text-primary dark:text-indigo-400">
                      {solved}/{total}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <ChevronRight
                  className="h-5 w-5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
