"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  bulkDeleteQuestionsAction,
  bulkMoveQuestionsAction,
  createQuestionAction,
  deleteQuestionAction,
  updateQuestionAction,
} from "@/app/actions/admin";
import type { Language, OptionKey } from "@/types";
import type { DbCategory, DbQuestion, DbSubcategory } from "@/types/admin";

export function QuestionsTab({
  categories,
  subcategories,
  questions,
  onRefresh,
  onConfirm,
  onNotify,
}: {
  categories: DbCategory[];
  subcategories: DbSubcategory[];
  questions: DbQuestion[];
  onRefresh: () => Promise<void>;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  }) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState("");
  const [filterLang, setFilterLang] = useState<"all" | Language>("all");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [subcategoryId, setSubcategoryId] = useState(
    subcategories[0]?.id ?? ""
  );
  const [language, setLanguage] = useState<Language>("en");
  const [text, setText] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [answer, setAnswer] = useState<OptionKey>("A");
  const [explanation, setExplanation] = useState("");
  const [sourceLine, setSourceLine] = useState("");
  const [saving, setSaving] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetSubId, setBulkTargetSubId] = useState(
    subcategories[0]?.id ?? ""
  );

  const subMap = useMemo(() => {
    const catMap = new Map(categories.map((c) => [c.id, c]));
    return new Map(
      subcategories.map((s) => {
        const cat = catMap.get(s.category_id);
        return [
          s.id,
          `${cat?.name_en ?? ""} > ${s.name} ${s.year ?? ""}`.trim(),
        ];
      })
    );
  }, [categories, subcategories]);

  const filtered = useMemo(() => {
    const qLower = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (filterLang !== "all" && q.language !== filterLang) return false;
      if (!qLower) return true;
      return (
        q.text.toLowerCase().includes(qLower) ||
        q.explanation.toLowerCase().includes(qLower)
      );
    });
  }, [questions, search, filterLang]);

  const openNewForm = () => {
    setEditingId(null);
    setSubcategoryId(subcategories[0]?.id ?? "");
    setLanguage("en");
    setText("");
    setOptionA("");
    setOptionB("");
    setOptionC("");
    setOptionD("");
    setAnswer("A");
    setExplanation("");
    setSourceLine("");
    setShowForm(true);
  };

  const openEditForm = (q: DbQuestion) => {
    setEditingId(q.id);
    setSubcategoryId(q.subcategory_id);
    setLanguage(q.language);
    setText(q.text);
    setOptionA(q.option_a);
    setOptionB(q.option_b);
    setOptionC(q.option_c);
    setOptionD(q.option_d);
    setAnswer(q.answer);
    setExplanation(q.explanation);
    setSourceLine(q.source_line ?? "");
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      subcategoryId,
      language,
      text,
      optionA,
      optionB,
      optionC,
      optionD,
      answer,
      explanation,
      sourceLine,
    };
    const res = editingId
      ? await updateQuestionAction(editingId, payload)
      : await createQuestionAction(payload);
    setSaving(false);

    if (!res.ok) {
      onNotify(res.error ?? "Failed to save question.", true);
      return;
    }
    setShowForm(false);
    onNotify(editingId ? "Question updated." : "Question added.");
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm dark:border-slate-800 dark:bg-[#0F172A]"
          />
        </div>

        <select
          value={filterLang}
          onChange={(e) => setFilterLang(e.target.value as "all" | Language)}
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-800 dark:bg-[#0F172A]"
        >
          <option value="all">All Languages</option>
          <option value="en">English</option>
          <option value="te">Telugu</option>
        </select>

        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          Add Question
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-indigo-200 bg-white p-4 shadow-sm dark:border-indigo-900/60 dark:bg-[#0F172A]"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
            {editingId ? "Edit / Move Question" : "Add Question"}
          </h3>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <select
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              {subcategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {subMap.get(s.id)}
                </option>
              ))}
            </select>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="en">English</option>
              <option value="te">Telugu</option>
            </select>
          </div>

          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Question text..."
            required
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={optionA}
              onChange={(e) => setOptionA(e.target.value)}
              placeholder="Option A"
              required
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={optionB}
              onChange={(e) => setOptionB(e.target.value)}
              placeholder="Option B"
              required
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={optionC}
              onChange={(e) => setOptionC(e.target.value)}
              placeholder="Option C"
              required
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              type="text"
              value={optionD}
              onChange={(e) => setOptionD(e.target.value)}
              placeholder="Option D"
              required
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={answer}
              onChange={(e) => setAnswer(e.target.value as OptionKey)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            >
              <option value="A">Correct Answer: A</option>
              <option value="B">Correct Answer: B</option>
              <option value="C">Correct Answer: C</option>
              <option value="D">Correct Answer: D</option>
            </select>

            <input
              type="text"
              value={sourceLine}
              onChange={(e) => setSourceLine(e.target.value)}
              placeholder="From the PDF (optional)"
              className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <textarea
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explanation..."
            required
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-primary px-5 text-sm font-semibold text-white"
            >
              {saving ? "Saving..." : "Save Question"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-semibold dark:border-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={
                  filtered.slice(0, 50).length > 0 &&
                  filtered.slice(0, 50).every((q) => selectedIds.includes(q.id))
                }
                onChange={(e) => {
                  const visibleIds = filtered.slice(0, 50).map((q) => q.id);
                  setSelectedIds(e.target.checked ? visibleIds : []);
                }}
                className="h-4 w-4 rounded border-slate-300 text-primary"
              />
              Select visible ({selectedIds.length} selected)
            </label>

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Bulk move target subcategory"
                  value={bulkTargetSubId}
                  onChange={(e) => setBulkTargetSubId(e.target.value)}
                  className="min-h-[36px] max-w-[200px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {subcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {subMap.get(s.id)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await bulkMoveQuestionsAction(
                      selectedIds,
                      bulkTargetSubId
                    );
                    if (!res.ok) {
                      onNotify(res.error ?? "Bulk move failed.", true);
                      return;
                    }
                    onNotify(`Moved ${selectedIds.length} questions.`);
                    setSelectedIds([]);
                    await onRefresh();
                  }}
                  className="min-h-[36px] rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover"
                >
                  Move
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfirm({
                      title: `Delete ${selectedIds.length} questions?`,
                      message:
                        "Selected questions will be removed from practice and leaderboard accuracy calculations (earned streak days remain).",
                      confirmLabel: "Delete All",
                      action: async () => {
                        const res = await bulkDeleteQuestionsAction(selectedIds);
                        if (!res.ok) {
                          onNotify(res.error ?? "Bulk delete failed.", true);
                          return;
                        }
                        onNotify(`Deleted ${selectedIds.length} questions.`);
                        setSelectedIds([]);
                        await onRefresh();
                      },
                    })
                  }
                  className="min-h-[36px] rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-wrong dark:border-red-900/50 dark:bg-red-950/40"
                >
                  Delete ({selectedIds.length})
                </button>
              </div>
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0F172A]">
            No questions found. Upload JSON files or add a question above.
          </div>
        ) : (
          filtered.slice(0, 50).map((q) => (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  <input
                    type="checkbox"
                    aria-label={`Select question ${q.id}`}
                    checked={selectedIds.includes(q.id)}
                    onChange={(e) =>
                      setSelectedIds((prev) =>
                        e.target.checked
                          ? [...prev, q.id]
                          : prev.filter((id) => id !== q.id)
                      )
                    }
                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-primary"
                  />
                  <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary dark:text-indigo-400">
                    {subMap.get(q.subcategory_id)} •{" "}
                    {q.language === "te" ? "Telugu" : "English"} • Ans:{" "}
                    {q.answer}
                  </p>
                  <p
                    className={`mt-1 whitespace-pre-line text-sm font-semibold text-slate-900 dark:text-slate-50 ${
                      q.language === "te" ? "telugu-text" : ""
                    }`}
                  >
                    {q.text}
                  </p>
                </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Edit question"
                    onClick={() => openEditForm(q)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete question"
                    onClick={() =>
                      onConfirm({
                        title: "Delete question?",
                        message:
                          "This question will be removed from practice and leaderboard accuracy calculations (earned streak days remain).",
                        confirmLabel: "Delete",
                        action: async () => {
                          await deleteQuestionAction(q.id);
                          onNotify("Question deleted.");
                          await onRefresh();
                        },
                      })
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-wrong dark:border-red-900/50 dark:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
