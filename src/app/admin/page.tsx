import { redirect } from "next/navigation";
import { getAdminDashboardDataAction } from "@/app/actions/admin";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getSessionUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    redirect("/");
  }

  const initialData = await getAdminDashboardDataAction();

  return <AdminDashboard currentAdminId={user.id} initialData={initialData} />;
}
