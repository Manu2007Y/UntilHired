import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeUsername } from "@/lib/utils";

const mockMaybeSingle = vi.fn();
const mockIlike = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = vi.fn(() => ({ ilike: mockIlike }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock("@/lib/supabase-server", () => ({
  getSupabaseServer: () => ({ from: mockFrom }),
}));

const mockSetSessionCookie = vi.fn();
const mockEnsureFirstAdminSeeded = vi.fn();

vi.mock("@/lib/session", () => ({
  setSessionCookie: (...args: unknown[]) => mockSetSessionCookie(...args),
  clearSessionCookie: vi.fn(),
  ensureFirstAdminSeeded: () => mockEnsureFirstAdminSeeded(),
}));

import { loginAction } from "@/app/actions/auth";

describe("username normalization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("trims whitespace and lowercases mixed-case usernames", () => {
    expect(normalizeUsername("  Kalyan_Kumar  ")).toBe("kalyan_kumar");
    expect(normalizeUsername("\tADMIN\n")).toBe("admin");
    expect(normalizeUsername("   ")).toBe("");
  });

  it("rejects empty or whitespace-only usernames in loginAction", async () => {
    const res = await loginAction("   ");
    expect(res.ok).toBe(false);
    expect(res.error).toBe("Please enter your username");
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it("queries with normalized username and logs in when matched", async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        id: "user-1",
        username: "kalyan_kumar",
        display_name: "Kalyan",
        role: "user",
        preferred_language: "te",
      },
      error: null,
    });

    const res = await loginAction("  Kalyan_Kumar  ");

    expect(mockIlike).toHaveBeenCalledWith("username", "kalyan_kumar");
    expect(mockSetSessionCookie).toHaveBeenCalledWith("user-1");
    expect(res).toEqual({
      ok: true,
      user: {
        id: "user-1",
        username: "kalyan_kumar",
        displayName: "Kalyan",
        role: "user",
        preferredLanguage: "te",
      },
    });
  });

  it("returns 'Username does not exist' when no user matches", async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const res = await loginAction("  Unknown_User ");
    expect(res).toEqual({ ok: false, error: "Username does not exist" });
    expect(mockSetSessionCookie).not.toHaveBeenCalled();
  });
});
