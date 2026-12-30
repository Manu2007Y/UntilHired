"use client";

import { Download } from "lucide-react";

export function BackupTab() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
      <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
        Database Backup
      </h2>
      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
        Download all tables (users, categories, subcategories, upload batches,
        questions, attempts, resets, streak days, and reports) as a single JSON
        file.
      </p>

      <a
        href="/api/admin/backup"
        download
        className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover"
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Download Full Backup (.json)
      </a>
    </div>
  );
}
