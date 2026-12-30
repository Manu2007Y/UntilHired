import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-guard";
import { getSupabaseServer } from "@/lib/supabase-server";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServer();

  const [
    users,
    categories,
    subcategories,
    uploadBatches,
    questions,
    attempts,
    resets,
    streakDays,
    reports,
  ] = await Promise.all([
    supabase.from("users").select("*"),
    supabase.from("categories").select("*"),
    supabase.from("subcategories").select("*"),
    supabase.from("upload_batches").select("*"),
    supabase.from("questions").select("*"),
    supabase.from("attempts").select("*"),
    supabase.from("resets").select("*"),
    supabase.from("streak_days").select("*"),
    supabase.from("reports").select("*"),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    users: users.data ?? [],
    categories: categories.data ?? [],
    subcategories: subcategories.data ?? [],
    upload_batches: uploadBatches.data ?? [],
    questions: questions.data ?? [],
    attempts: attempts.data ?? [],
    resets: resets.data ?? [],
    streak_days: streakDays.data ?? [],
    reports: reports.data ?? [],
  };

  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="untilhired-backup-${today}.json"`,
    },
  });
}
