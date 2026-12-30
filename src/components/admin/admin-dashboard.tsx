"use client";

import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { getAdminDashboardDataAction } from "@/app/actions/admin";
import { BackupTab } from "@/components/admin/backup-tab";
import { CategoriesTab } from "@/components/admin/categories-tab";
import { ConfirmModal } from "@/components/admin/confirm-modal";
import { QuestionsTab } from "@/components/admin/questions-tab";
import { ReportsTab } from "@/components/admin/reports-tab";
import { UploadTab } from "@/components/admin/upload-tab";
import { UsersTab } from "@/components/admin/users-tab";
import type {
  DbCategory,
  DbQuestion,
  DbReport,
  DbSubcategory,
  DbUploadBatch,
  DbUser,
} from "@/types/admin";
import { cn } from "@/lib/utils";

type AdminTab =
  | "users"
  | "categories"
  | "questions"
  | "upload"
  | "reports"
  | "backup";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "users", label: "Users" },
  { id: "categories", label: "Categories" },
  { id: "questions", label: "Questions" },
  { id: "upload", label: "Upload" },
  { id: "reports", label: "Reports" },
  { id: "backup", label: "Backup" },
];

export function AdminDashboard({
  currentAdminId,
  initialData,
}: {
  currentAdminId: string;
  initialData: {
    users: DbUser[];
    categories: DbCategory[];
    subcategories: DbSubcategory[];
    questions: DbQuestion[];
    batches: DbUploadBatch[];
    reports: DbReport[];
  };
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>("users");
  const [data, setData] = useState(initialData);
  const [toast, setToast] = useState<{ msg: string; isError?: boolean } | null>(
    null
  );

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const notify = (msg: string, isError = false) => {
    setToast({ msg, isError });
    setTimeout(() => setToast(null), 3500);
  };

  const refresh = async () => {
    const fresh = await getAdminDashboardDataAction();
    setData(fresh);
  };

  const openConfirm = (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    action: () => Promise<void>;
  }) => {
    setConfirmState({ open: true, ...opts });
  };

  const openReportsCount = data.reports.filter(
    (r) => r.status === "open"
  ).length;

  return (
    <div className="mx-auto max-w-md px-4 pt-4 md:max-w-none md:px-0 md:pt-0">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Admin Panel
          </h1>
        </div>
      </div>

      {/* Scrollable Tabs on Mobile */}
      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "min-h-[42px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-primary text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-300"
              )}
            >
              {t.label}
              {t.id === "reports" && openReportsCount > 0 && (
                <span className="ml-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                  {openReportsCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {toast && (
        <div
          role="status"
          className={cn(
            "mb-4 rounded-xl border px-4 py-2.5 text-xs font-semibold",
            toast.isError
              ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          )}
        >
          {toast.msg}
        </div>
      )}

      {activeTab === "users" && (
        <UsersTab
          users={data.users}
          currentAdminId={currentAdminId}
          onRefresh={refresh}
          onConfirm={openConfirm}
          onNotify={notify}
        />
      )}

      {activeTab === "categories" && (
        <CategoriesTab
          categories={data.categories}
          subcategories={data.subcategories}
          questions={data.questions}
          onRefresh={refresh}
          onConfirm={openConfirm}
          onNotify={notify}
        />
      )}

      {activeTab === "questions" && (
        <QuestionsTab
          categories={data.categories}
          subcategories={data.subcategories}
          questions={data.questions}
          onRefresh={refresh}
          onConfirm={openConfirm}
          onNotify={notify}
        />
      )}

      {activeTab === "upload" && (
        <UploadTab
          categories={data.categories}
          subcategories={data.subcategories}
          batches={data.batches}
          onRefresh={refresh}
          onConfirm={openConfirm}
          onNotify={notify}
        />
      )}

      {activeTab === "reports" && (
        <ReportsTab
          reports={data.reports}
          onRefresh={refresh}
          onNotify={notify}
        />
      )}

      {activeTab === "backup" && <BackupTab />}

      <ConfirmModal
        open={Boolean(confirmState?.open)}
        title={confirmState?.title ?? ""}
        message={confirmState?.message ?? ""}
        confirmLabel={confirmState?.confirmLabel}
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          await confirmState.action();
          setConfirmLoading(false);
          setConfirmState(null);
        }}
      />
    </div>
  );
}
