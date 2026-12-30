import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseServer } from "@/lib/supabase-server";
import type { SampleUser } from "@/types";

const COOKIE_NAME = "uh_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "SESSION_SECRET must be set in environment variables (at least 16 characters)."
    );
  }
  return secret;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(userId: string): string {
  const payload = JSON.stringify({ userId, iat: Date.now() });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { userId?: string };
    if (!parsed.userId || typeof parsed.userId !== "string") return null;
    return { userId: parsed.userId };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

/**
 * Ensures the first admin from ADMIN_USERNAME exists if no admin is in the DB yet.
 */
export async function ensureFirstAdminSeeded(): Promise<void> {
  const rawAdmin = process.env.ADMIN_USERNAME;
  if (!rawAdmin) return;

  const normalized = rawAdmin.trim().toLowerCase();
  if (!normalized) return;

  const supabase = getSupabaseServer();
  const { data: existingAdmins, error: checkError } = await supabase
    .from("users")
    .select("id")
    .eq("role", "admin")
    .limit(1);

  if (checkError) {
    throw checkError;
  }

  if (existingAdmins && existingAdmins.length > 0) {
    return;
  }

  await supabase.from("users").insert({
    username: normalized,
    display_name: rawAdmin.trim(),
    role: "admin",
    preferred_language: "te",
  });
}

export async function getSessionUserIdFromCookie(): Promise<string | null> {
  try {
    if (!process.env.SESSION_SECRET) return null;
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    const verified = verifySessionToken(token);
    return verified?.userId ?? null;
  } catch {
    return null;
  }
}

/**
 * Reads the signed cookie and rechecks that the user still exists in Supabase.
 * Role is always read fresh from the database.
 */
export async function getSessionUser(): Promise<SampleUser | null> {
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return null;
    }
    if (!process.env.SESSION_SECRET) {
      return null;
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const verified = verifySessionToken(token);
    if (!verified) return null;

    const supabase = getSupabaseServer();
    const { data, error } = await supabase
      .from("users")
      .select("id, username, display_name, role, preferred_language")
      .eq("id", verified.userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return {
      id: data.id,
      username: data.username,
      displayName: data.display_name,
      role: data.role === "admin" ? "admin" : "user",
      preferredLanguage: data.preferred_language === "en" ? "en" : "te",
    };
  } catch {
    return null;
  }
}
