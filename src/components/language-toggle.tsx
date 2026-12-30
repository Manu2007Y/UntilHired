"use client";

import { useApp } from "@/context/app-context";
import { cn } from "@/lib/utils";

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useApp();

  return (
    <div
      role="group"
      aria-label="Select question language"
      className={cn(
        "inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900",
        compact ? "h-9" : "min-h-[40px]"
      )}
    >
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={cn(
          "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
          language === "en"
            ? "bg-white text-primary shadow-sm dark:bg-slate-800 dark:text-indigo-400"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
        )}
      >
        ENG
      </button>
      <button
        type="button"
        onClick={() => setLanguage("te")}
        className={cn(
          "telugu-text rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
          language === "te"
            ? "bg-white text-primary shadow-sm dark:bg-slate-800 dark:text-indigo-400"
            : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
        )}
      >
        తెలుగు
      </button>
    </div>
  );
}
