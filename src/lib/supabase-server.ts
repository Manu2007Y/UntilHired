import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getE2EMockSupabaseClient } from "@/lib/supabase-e2e-mock";

let cachedClient: SupabaseClient | null = null;

/**
 * Server-only Supabase client using the service role key.
 * Never import this file from a client component.
 */
export function getSupabaseServer(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("getSupabaseServer must only be called on the server.");
  }

  if (
    process.env.NODE_ENV !== "production" &&
    process.env.UNTILHIRED_E2E_MOCK === "1"
  ) {
    return getE2EMockSupabaseClient();
  }

  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment variables."
    );
  }

  cachedClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}
