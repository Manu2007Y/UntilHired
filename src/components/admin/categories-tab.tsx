"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createCategoryAction,
  createSubcategoryAction,
  deleteCategoryAction,
  deleteSubcategoryAction,
  moveCategoryOrderAction,
  renameCategoryAction,
  renameSubcategoryAction,
} from "@/app/actions/admin";
import type { DbCategory, DbQuestion, DbSubcategory } from "@/types/admin";

export function CategoriesTab({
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
  const [nameTe, setNameTe] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [year, setYear] = useState(2026);
  const [saving, setSaving] = useState(false);

  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatTe, setEditCatTe] = useState("");
  const [editCatEn, setEditCatEn] = useState("");

  const [newSubName, setNewSubName] = useState("");
  const [newSubYear, setNewSubYear] = useState<string>("2026");

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createCategoryAction({ nameTe, nameEn, year });
    setSaving(false);
    if (!res.ok) {
      onNotify(res.error ?? "Failed to create category.", true);
      return;
    }
    setNameTe("");
    setNameEn("");
    onNotify(`Category created with 12 months for ${year}.`);
    await onRefresh();
  };

  const handleRenameCategory = async (catId: string) => {
    setSaving(true);
    const res = await renameCategoryAction(catId, editCatTe, editCatEn);
    setSaving(false);
    if (!res.ok) {
      onNotify(res.error ?? "Failed to rename category.", true);
      return;
    }
    setEditingCatId(null);
    onNotify("Category renamed.");
    await onRefresh();
  };

  const handleAddSubcategory = async (catId: string) => {
    if (!newSubName.trim()) return;
    setSaving(true);
    const yr = newSubYear.trim() ? Number(newSubYear) : null;
    const res = await createSubcategoryAction({
      categoryId: catId,
      name: newSubName,
      year: Number.isFinite(yr) ? yr : null,
      month: null,
    });
    setSaving(false);
    if (!res.ok) {
      onNotify(res.error ?? "Failed to add subcategory.", true);
      return;
    }
    setNewSubName("");
    onNotify("Subcategory added.");
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAddCategory}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <FolderPlus className="h-4 w-4 text-primary" aria-hidden="true" />
          Add Category (auto-creates Jan–Dec)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <input
            type="text"
            value={nameTe}
            onChange={(e) => setNameTe(e.target.value)}
            placeholder="Telugu name"
            className="telugu-text min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            required
          />
          <input
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="English name"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            required
          />
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value) || 2026)}
            min={2020}
            max={2100}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Creating..." : "Create Category"}
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {categories.map((cat, idx) => {
          const catSubs = subcategories.filter((s) => s.category_id === cat.id);
          const subIds = new Set(catSubs.map((s) => s.id));
          const catQCount = questions.filter((q) =>
            subIds.has(q.subcategory_id)
          ).length;
          const isExpanded = expandedCatId === cat.id;
          const isEditing = editingCatId === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editCatTe}
                      onChange={(e) => setEditCatTe(e.target.value)}
                      className="telugu-text min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={editCatEn}
                      onChange={(e) => setEditCatEn(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleRenameCategory(cat.id)}
                      className="min-h-[40px] rounded-xl bg-primary px-4 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCatId(isExpanded ? null : cat.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0">
                      <p className="telugu-text truncate text-sm font-bold text-slate-900 dark:text-slate-50">
                        {cat.name_te}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {cat.name_en} • {catSubs.length} subcategories •{" "}
                        {catQCount} questions
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Move up"
                      disabled={idx === 0}
                      onClick={async () => {
                        await moveCategoryOrderAction(cat.id, "up");
                        await onRefresh();
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move down"
                      disabled={idx === categories.length - 1}
                      onClick={async () => {
                        await moveCategoryOrderAction(cat.id, "down");
                        await onRefresh();
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Rename category"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setEditCatTe(cat.name_te);
                        setEditCatEn(cat.name_en);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete category"
                      onClick={() =>
                        onConfirm({
                          title: "Delete category?",
                          message:
                            catQCount > 0
                              ? `"${cat.name_en}" has ${catQCount} questions! Deleting it will remove all its subcategories and questions.`
                              : `Delete "${cat.name_en}" and its ${catSubs.length} subcategories?`,
                          confirmLabel: "Delete Category",
                          action: async () => {
                            await deleteCategoryAction(cat.id);
                            onNotify(`Deleted "${cat.name_en}".`);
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
              )}

              {isExpanded && (
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-3 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="New custom subcategory"
                      className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="number"
                      value={newSubYear}
                      onChange={(e) => setNewSubYear(e.target.value)}
                      placeholder="Year"
                      className="min-h-[40px] w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSubcategory(cat.id)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {catSubs.map((sub) => {
                      const subQCount = questions.filter(
                        (q) => q.subcategory_id === sub.id
                      ).length;
                      return (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {sub.name} {sub.year ?? ""}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {subQCount} questions
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="Rename subcategory"
                              onClick={async () => {
                                const next = window.prompt(
                                  "Rename subcategory:",
                                  sub.name
                                );
                                if (next && next.trim()) {
                                  await renameSubcategoryAction(sub.id, next);
                                  await onRefresh();
                                }
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete subcategory"
                              onClick={() =>
                                onConfirm({
                                  title: "Delete subcategory?",
                                  message:
                                    subQCount > 0
                                      ? `"${sub.name} ${sub.year ?? ""}" has ${subQCount} questions! Deleting it will remove those questions.`
                                      : `Delete "${sub.name} ${sub.year ?? ""}"?`,
                                  confirmLabel: "Delete",
                                  action: async () => {
                                    await deleteSubcategoryAction(sub.id);
                                    onNotify("Subcategory deleted.");
                                    await onRefresh();
                                  },
                                })
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-wrong hover:bg-red-100/70 dark:hover:bg-red-950/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
