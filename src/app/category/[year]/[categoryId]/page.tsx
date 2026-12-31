"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Clock, RefreshCw } from "lucide-react";
import { getCategoryMonthsAction } from "@/app/actions/practice";
import { useApp } from "@/context/app-context";
import { CategoryIcon } from "@/components/ui/category-icon";
import type { PublicCategory, PublicSubcategory } from "@/types/practice";
import { cn } from "@/lib/utils";

export default function CategoryMonthsPage({
  params,
}: {
  params: Promise<{ year: string; categoryId: string }>;
}) {
  const { year: yearParam, categoryId } = use(params);
  const year = Number(yearParam) || 2026;
  const { language, homeCache } = useApp();

  const cachedCategory =
    homeCache?.key === `${language}-${year}`
      ? homeCache.categories.find(
          (c) => c.id === categoryId || c.slug === categoryId
        ) ?? null
      : null;
  const cachedSubcategories =
    cachedCategory && homeCache?.subcategoriesByCatId
      ? homeCache.subcategoriesByCatId[cachedCategory.id] ?? null
      : null;

  const [category, setCategory] = useState<PublicCategory | null>(
    cachedCategory
  );
  const [subcategories, setSubcategories] = useState<PublicSubcategory[]>(
    cachedSubcategories ?? []
  );
  const [loading, setLoading] = useState(
    !(cachedCategory && cachedSubcategories)
  );
  const [error, setError] = useState<string | null>(null);

  const hasInitialCache = Boolean(cachedCategory && cachedSubcategories);

  const loadMonths = useCallback(async () => {
    if (!hasInitialCache) {
      setLoading(true);
    }
    setError(null);
    const res = await getCategoryMonthsAction(year, categoryId, language);
    if (!res.ok) {
      if (!hasInitialCache) {
        setError(res.error);
      }
    } else {
      setCategory(res.category);
      setSubcategories(res.subcategories);
    }
    setLoading(false);
  }, [year, categoryId, language, hasInitialCache]);

  useEffect(() => {
    loadMonths();
  }, [loadMonths]);

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
        <div className="h-16 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-[72px] animate-pulse rounded-2xl bg-white dark:bg-slate-900"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="mx-auto max-w-md px-4 py-10 text-center">
        <p className="text-base font-semibold text-slate-800 dark:text-slate-200">
          {error ?? "Category not found."}
        </p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            type="button"
            onClick={loadMonths}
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
          {subcategories.map((sub) => {
            const pct =
              sub.total > 0 ? Math.round((sub.solved / sub.total) * 100) : 0;

            if (sub.total === 0) {
              return (
                <div
                  key={sub.id}
                  className="flex min-h-[68px] items-center justify-between rounded-2xl border border-slate-200/80 bg-white/60 px-4 py-3 opacity-75 dark:border-slate-800 dark:bg-slate-900/40"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {sub.name} {sub.year ?? ""}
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
                      {sub.name} {sub.year ?? ""}
                    </p>
                    <span className="text-xs font-semibold text-primary dark:text-indigo-400">
                      {sub.solved}/{sub.total}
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
