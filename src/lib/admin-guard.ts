import { getSessionUser } from "@/lib/session";
import type { SampleUser } from "@/types";

/**
 * Server-side admin guard. Must be called at the start of every admin action/route.
 */
export async function requireAdmin(): Promise<SampleUser> {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Admin access required.");
  }
  return user;
}
