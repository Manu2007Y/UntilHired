"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  FolderInput,
  Trash2,
} from "lucide-react";
import {
  deleteUploadBatchAction,
  moveUploadBatchAction,
  previewUploadAction,
  publishUploadAction,
} from "@/app/actions/admin-upload";
import type { Language } from "@/types";
import type {
  DbCategory,
  DbSubcategory,
  DbUploadBatch,
  UploadPreviewResult,
} from "@/types/admin";

export function UploadTab({
  categories,
  subcategories,
  batches,
  onRefresh,
  onConfirm,
  onNotify,
}: {
  categories: DbCategory[];
  subcategories: DbSubcategory[];
  batches: DbUploadBatch[];
  onRefresh: () => Promise<void>;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  }) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [language, setLanguage] = useState<Language>("en");
  const [targetSubId, setTargetSubId] = useState<string>("");
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [preview, setPreview] = useState<UploadPreviewResult | null>(null);
  const [busy, setBusy] = useState(false);

  const [movingBatchId, setMovingBatchId] = useState<string | null>(null);
  const [moveTargetSubId, setMoveTargetSubId] = useState<string>("");

  const catSubs = subcategories.filter((s) => s.category_id === categoryId);
  const nonMonthSubs = catSubs.filter((s) => s.month === null);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setBusy(true);
    const files: { name: string; content: string }[] = [];
    for (const file of Array.from(fileList)) {
      const content = await file.text();
      files.push({ name: file.name, content });
    }
    setFileNames(files.map((f) => f.name));

    const result = await previewUploadAction({
      categoryId,
      language,
      targetSubcategoryId: targetSubId || undefined,
      files,
    });
    setPreview(result);
    setBusy(false);
  };

  const handlePublish = async () => {
    if (!preview || preview.validItems.length === 0) return;
    setBusy(true);
    const res = await publishUploadAction({
      categoryId,
      language,
      fileNames,
      items: preview.validItems,
    });
    setBusy(false);
    if (!res.ok) {
      onNotify(res.error ?? "Publish failed.", true);
      return;
    }
    onNotify(`Published ${res.insertedCount} questions.`);
    setPreview(null);
    setFileNames([]);
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <FileUp className="h-4 w-4 text-primary" aria-hidden="true" />
          Upload Questions (JSON)
        </h2>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setTargetSubId("");
              setPreview(null);
            }}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_en}
              </option>
            ))}
          </select>

          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value as Language);
              setPreview(null);
            }}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="en">English</option>
            <option value="te">Telugu</option>
          </select>

          <select
            value={targetSubId}
            onChange={(e) => {
              setTargetSubId(e.target.value);
              setPreview(null);
            }}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">Auto-sort by month &amp; year</option>
            {nonMonthSubs.map((s) => (
              <option key={s.id} value={s.id}>
                Target: {s.name} {s.year ?? ""}
              </option>
            ))}
          </select>
        </div>

        <label className="mt-3 flex min-h-[56px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center hover:border-primary/60 dark:border-slate-700 dark:bg-slate-900/50">
          <span className="text-sm font-semibold text-primary dark:text-indigo-400">
            {busy ? "Processing files..." : "Select one or more .json files"}
          </span>
          <span className="mt-0.5 text-xs text-slate-500">
            {fileNames.length > 0 ? fileNames.join(", ") : "UTF-8 JSON format"}
          </span>
          <input
            type="file"
            accept=".json,application/json"
            multiple
            disabled={busy}
            onChange={handleFilesSelected}
            className="sr-only"
          />
        </label>

        {preview && (
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            {preview.languageWarnings.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-streak-soft/60 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <p className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Language script warning
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {preview.languageWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {preview.rows.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Preview per month
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {preview.rows.map((r) => (
                    <div
                      key={r.subcategoryId}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                    >
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {r.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-correct">
                          {r.newCount} new
                        </span>
                        <span className="text-slate-500">
                          {r.duplicateCount} dup
                        </span>
                        {r.errorCount > 0 && (
                          <span className="font-semibold text-wrong">
                            {r.errorCount} err
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {preview.errors.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
                <p className="font-bold">
                  Errors ({preview.errors.length})
                </p>
                <ul className="mt-1 max-h-36 list-disc overflow-y-auto pl-5">
                  {preview.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Total: {preview.totalNew} new • {preview.totalDuplicates}{" "}
                duplicates • {preview.totalErrors} errors
              </p>

              <button
                type="button"
                disabled={busy || preview.totalNew === 0}
                onClick={handlePublish}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Publish {preview.totalNew} Valid Questions
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Past Upload Batches */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
          Past Uploads ({batches.length})
        </h3>
        {batches.map((b) => {
          const cat = catMap.get(b.category_id);
          const isMoving = movingBatchId === b.id;

          return (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                    {cat?.name_en ?? "Category"} •{" "}
                    {b.language === "te" ? "Telugu" : "English"} (
                    {b.question_count ?? 0} active)
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    Files: {b.file_names.join(", ") || "—"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMovingBatchId(isMoving ? null : b.id);
                      setMoveTargetSubId(subcategories[0]?.id ?? "");
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    <FolderInput className="h-3.5 w-3.5" />
                    Move
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onConfirm({
                        title: "Delete upload batch?",
                        message:
                          "This will remove all questions from this upload batch.",
                        confirmLabel: "Delete Upload",
                        action: async () => {
                          await deleteUploadBatchAction(b.id);
                          onNotify("Upload batch deleted.");
                          await onRefresh();
                        },
                      })
                    }
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-wrong dark:border-red-900/50 dark:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              {isMoving && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <select
                    value={moveTargetSubId}
                    onChange={(e) => setMoveTargetSubId(e.target.value)}
                    className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    {subcategories.map((s) => (
                      <option key={s.id} value={s.id}>
                        {catMap.get(s.category_id)?.name_en} &gt; {s.name}{" "}
                        {s.year ?? ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={async () => {
                      await moveUploadBatchAction(b.id, moveTargetSubId);
                      setMovingBatchId(null);
                      onNotify("Upload batch moved.");
                      await onRefresh();
                    }}
                    className="min-h-[40px] rounded-xl bg-primary px-4 text-xs font-semibold text-white"
                  >
                    Move All
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
