"use server";

import { z } from "zod";
import { getSupabaseServer } from "@/lib/supabase-server";
import {
  clearSessionCookie,
  ensureFirstAdminSeeded,
  setSessionCookie,
} from "@/lib/session";
import type { SampleUser } from "@/types";

const LoginSchema = z.object({
  username: z.string().trim().min(1, "Please enter your username"),
});

export interface LoginResult {
  ok: boolean;
  user?: SampleUser;
  error?: string;
}

export async function loginAction(rawUsername: string): Promise<LoginResult> {
  const parsed = LoginSchema.safeParse({ username: rawUsername });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please enter your username",
    };
  }

  const normalized = parsed.data.username.toLowerCase();

  try {
    await ensureFirstAdminSeeded();

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from("users")
      .select("id, username, display_name, role")
      .ilike("username", normalized)
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        error:
          "Database is waking up or unreachable. Please tap Continue again.",
      };
    }

    if (!data || data.username.toLowerCase() !== normalized) {
      return { ok: false, error: "Username does not exist" };
    }

    await setSessionCookie(data.id);

    return {
      ok: true,
      user: {
        id: data.id,
        username: data.username,
        displayName: data.display_name,
        role: data.role === "admin" ? "admin" : "user",
      },
    };
  } catch (err) {
    console.error("loginAction error:", err);
    const detail =
      process.env.NODE_ENV !== "production" &&
      err &&
      typeof err === "object" &&
      "message" in err
        ? ` (${String((err as { message: unknown }).message)})`
        : "";
    return {
      ok: false,
      error: `Could not connect to the database. Check your .env.local keys and try again.${detail}`,
    };
  }
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
}
