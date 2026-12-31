"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  ClipboardList,
  Flame,
  Home,
  ShieldCheck,
  Trophy,
  User,
} from "lucide-react";
import { useApp } from "@/context/app-context";
import { LoginScreen } from "@/components/login-screen";
import { cn, getInitials } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/wrong-answers", label: "Wrong Answers", icon: ClipboardList },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, streakDays, openReportsCount } = useApp();
  const pathname = usePathname();

  if (!user) {
    return <LoginScreen />;
  }

  const isPracticeRoute = pathname.startsWith("/practice");

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#020617] dark:text-[#F8FAFC]">
      {/* Desktop Top Navigation */}
      <header className="sticky top-0 z-30 hidden border-b border-slate-200/80 bg-white/90 backdrop-blur-md md:block dark:border-slate-800 dark:bg-[#0F172A]/90">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
                <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>UntilHired</span>
            </Link>

            <nav aria-label="Main navigation" className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/" ||
                      pathname.startsWith("/category") ||
                      pathname.startsWith("/practice")
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary-soft text-primary dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={cn(
                    "ml-1 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors",
                    pathname.startsWith("/admin")
                      ? "border-primary bg-primary text-white"
                      : "border-indigo-200 bg-indigo-50/70 text-primary hover:bg-indigo-100/70 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin Panel
                  {openReportsCount > 0 && (
                    <span className="rounded-full bg-wrong px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {openReportsCount}
                    </span>
                  )}
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-streak-soft px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5 fill-streak text-streak" aria-hidden="true" />
              <span>{streakDays} Days Streak</span>
            </div>

            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary dark:bg-indigo-950 dark:text-indigo-300">
                {getInitials(user.displayName)}
              </span>
              <span>{user.displayName}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Top Header (shown on top-level tabs; Category & Practice have their own header) */}
      {!isPracticeRoute && !pathname.startsWith("/category") && (
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-[#0F172A]/95">
          <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
            <Link
              href="/"
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              UntilHired
            </Link>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-streak-soft px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
                <Flame
                  className="h-3.5 w-3.5 fill-streak text-streak"
                  aria-hidden="true"
                />
                <span>{streakDays} Days</span>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] pb-24 md:px-4 md:pb-10 md:pt-6 lg:px-6">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-[#0F172A]/95"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" ||
                  pathname.startsWith("/category") ||
                  pathname.startsWith("/practice")
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "text-primary dark:text-indigo-400"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                )}
              >
                <Icon
                  className={cn("h-5 w-5", active && "stroke-[2.25]")}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
