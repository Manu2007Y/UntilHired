"use client";

import { useState } from "react";
import { Pencil, RotateCcw, Trash2, UserPlus } from "lucide-react";
import {
  createUserAction,
  deleteUserAction,
  renameUserAction,
  resetUserProgressAction,
} from "@/app/actions/admin";
import type { Language } from "@/types";
import type { DbUser } from "@/types/admin";

export function UsersTab({
  users,
  currentAdminId,
  onRefresh,
  onConfirm,
  onNotify,
}: {
  users: DbUser[];
  currentAdminId: string;
  onRefresh: () => Promise<void>;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  }) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Language>("te");
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState("");
  const [editDisplay, setEditDisplay] = useState("");

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await createUserAction({
      username,
      displayName,
      role: "user",
      preferredLanguage,
    });
    setSaving(false);
    if (!res.ok) {
      onNotify(res.error ?? "Failed to create user.", true);
      return;
    }
    setUsername("");
    setDisplayName("");
    setPreferredLanguage("te");
    onNotify("User created.");
    await onRefresh();
  };

  const handleSaveRename = async (userId: string) => {
    setSaving(true);
    const res = await renameUserAction(userId, editUsername, editDisplay);
    setSaving(false);
    if (!res.ok) {
      onNotify(res.error ?? "Failed to rename user.", true);
      return;
    }
    setEditingId(null);
    onNotify("User updated.");
    await onRefresh();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
      >
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-50">
          <UserPlus className="h-4 w-4 text-primary" aria-hidden="true" />
          Add User
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username (e.g. ravi_k)"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            required
          />
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Display name (e.g. Ravi K.)"
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
            required
          />
          <select
            aria-label="Default language"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value as Language)}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="te">తెలుగు (Default)</option>
            <option value="en">English</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {saving ? "Adding..." : "Create User"}
          </button>
        </div>
      </form>

      <div className="space-y-2.5">
        {users.map((u) => {
          const isSelf = u.id === currentAdminId;
          const isEditing = editingId === u.id;

          return (
            <div
              key={u.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
            >
              {isEditing ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={editDisplay}
                      onChange={(e) => setEditDisplay(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveRename(u.id)}
                      className="min-h-[40px] rounded-xl bg-primary px-4 text-xs font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold dark:border-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-50">
                        {u.display_name}
                      </p>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {u.preferred_language === "en" ? "ENG" : "తెలుగు"}
                      </span>
                      {u.role === "admin" && (
                        <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-bold text-primary dark:bg-indigo-950 dark:text-indigo-300">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      @{u.username}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(u.id);
                        setEditUsername(u.username);
                        setEditDisplay(u.display_name);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Rename
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onConfirm({
                          title: "Reset user progress?",
                          message: `This will clear all attempts, resets, and streak days for @${u.username}.`,
                          confirmLabel: "Reset Progress",
                          action: async () => {
                            await resetUserProgressAction(u.id);
                            onNotify(`Reset progress for @${u.username}.`);
                            await onRefresh();
                          },
                        })
                      }
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Reset
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirm({
                            title: "Delete user?",
                            message: `Delete @${u.username}? They will be removed from the leaderboard and logged out immediately.`,
                            confirmLabel: "Delete User",
                            action: async () => {
                              const res = await deleteUserAction(u.id);
                              if (!res.ok) {
                                onNotify(res.error ?? "Delete failed.", true);
                              } else {
                                onNotify(`Deleted @${u.username}.`);
                              }
                              await onRefresh();
                            },
                          })
                        }
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-semibold text-wrong hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    )}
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
