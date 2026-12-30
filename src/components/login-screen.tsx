"use client";

import { useState } from "react";
import { AlertCircle, BookOpenCheck } from "lucide-react";
import { useApp } from "@/context/app-context";

export function LoginScreen() {
  const { login } = useApp();
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = login(username);
    if (!res.ok) {
      setError(res.error ?? "Username does not exist");
    } else {
      setError(null);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-8 dark:bg-[#020617]">
      <div className="w-full max-w-[360px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-white shadow-md shadow-indigo-500/20">
            <BookOpenCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            UntilHired
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Private Current Affairs Practice
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0F172A]"
        >
          <label
            htmlFor="username-input"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Enter your username
          </label>
          <input
            id="username-input"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., kalyan_kumar"
            className="mt-2 min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
          />

          {error && (
            <div
              role="alert"
              className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="mt-4 min-h-[46px] w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover active:bg-primary-dark"
          >
            Continue
          </button>

          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Private friend group access • Contact admin for access
          </p>
        </form>

        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-white/60 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
          Stage 1 demo users:{" "}
          <button
            type="button"
            onClick={() => {
              setUsername("kalyan_kumar");
              setError(null);
            }}
            className="font-semibold text-primary underline-offset-2 hover:underline dark:text-indigo-400"
          >
            kalyan_kumar
          </button>{" "}
          or{" "}
          <button
            type="button"
            onClick={() => {
              setUsername("admin_manohar");
              setError(null);
            }}
            className="font-semibold text-primary underline-offset-2 hover:underline dark:text-indigo-400"
          >
            admin_manohar
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400 dark:text-slate-500">
          Telugu &amp; English available • Install as PWA
        </p>
      </div>
    </div>
  );
}
