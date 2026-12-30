"use client";

import { useState } from "react";
import { CheckCircle2, Flag, Pencil } from "lucide-react";
import {
  resolveReportAction,
  updateQuestionAction,
} from "@/app/actions/admin";
import type { OptionKey } from "@/types";
import type { DbReport } from "@/types/admin";

export function ReportsTab({
  reports,
  onRefresh,
  onNotify,
}: {
  reports: DbReport[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [editingReportId, setEditingReportId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editAnswer, setEditAnswer] = useState<OptionKey>("A");
  const [editExplanation, setEditExplanation] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <div className="space-y-3">
      {reports.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
          No reported questions right now.
        </div>
      ) : (
        reports.map((r) => {
          const q = r.question;
          const isEditing = editingReportId === r.id && q;

          return (
            <div
              key={r.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Flag className="h-3.5 w-3.5 text-streak" />
                  Reported by @{r.reporter_username}
                </span>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    r.status === "open"
                      ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                  }`}
                >
                  {r.status === "open" ? "Open" : "Resolved"}
                </span>
              </div>

              {r.note && (
                <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  Note: {r.note}
                </p>
              )}

              {q ? (
                <div className="mt-2.5">
                  <p
                    className={`whitespace-pre-line text-sm font-semibold text-slate-900 dark:text-slate-50 ${
                      q.language === "te" ? "telugu-text" : ""
                    }`}
                  >
                    {q.text}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Current Answer: {q.answer}
                  </p>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  (Question was deleted)
                </p>
              )}

              {isEditing && q && (
                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <textarea
                    rows={2}
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <select
                    value={editAnswer}
                    onChange={(e) => setEditAnswer(e.target.value as OptionKey)}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="A">Answer: A</option>
                    <option value="B">Answer: B</option>
                    <option value="C">Answer: C</option>
                    <option value="D">Answer: D</option>
                  </select>
                  <textarea
                    rows={2}
                    value={editExplanation}
                    onChange={(e) => setEditExplanation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        const res = await updateQuestionAction(q.id, {
                          subcategoryId: q.subcategory_id,
                          language: q.language,
                          text: editText,
                          optionA: q.option_a,
                          optionB: q.option_b,
                          optionC: q.option_c,
                          optionD: q.option_d,
                          answer: editAnswer,
                          explanation: editExplanation,
                          sourceLine: q.source_line ?? undefined,
                          note: q.note ?? undefined,
                        });
                        setSaving(false);
                        if (!res.ok) {
                          onNotify(res.error ?? "Update failed.", true);
                        } else {
                          setEditingReportId(null);
                          onNotify("Question updated.");
                          await onRefresh();
                        }
                      }}
                      className="min-h-[40px] rounded-xl bg-primary px-4 text-xs font-semibold text-white"
                    >
                      Save Question
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingReportId(null)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {q && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingReportId(r.id);
                      setEditText(q.text);
                      setEditAnswer(q.answer);
                      setEditExplanation(q.explanation);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Question
                  </button>
                )}

                {r.status === "open" && (
                  <button
                    type="button"
                    onClick={async () => {
                      await resolveReportAction(r.id);
                      onNotify("Report marked as resolved.");
                      await onRefresh();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-primary px-3.5 text-xs font-semibold text-white"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
