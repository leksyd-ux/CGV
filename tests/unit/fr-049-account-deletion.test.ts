import { describe, expect, it, vi } from "vitest";
import type { Result } from "@/lib/result";
import { deleteAccount } from "@/features/privacy/service";

const cleared = {
  addressesAnonymized: 1,
  addressesDeleted: 2,
  cartsDeleted: 1,
  notificationsDeleted: 3,
  rateLimitsDeleted: 4,
};

describe("FR-049 account deletion", () => {
  it("FR-049 deletes the Supabase identity before erasing app data", async () => {
    const calls: string[] = [];
    const result = await deleteAccount(
      { userId: "user-1", supabaseUid: "auth-1" },
      {
        deleteAuthUser: async (uid) => {
          calls.push(`auth:${uid}`);
          return { ok: true, data: { deleted: true } };
        },
        eraseData: async (userId) => {
          calls.push(`data:${userId}`);
          return { ok: true, data: cleared };
        },
      },
    );

    expect(calls).toEqual(["auth:auth-1", "data:user-1"]);
    expect(result).toEqual({ ok: true, data: { deleted: true, data: cleared } });
  });

  it("FR-049 keeps app data when Supabase deletion fails", async () => {
    const eraseData = vi.fn<(userId: string) => Promise<Result<typeof cleared>>>();
    const result = await deleteAccount(
      { userId: "user-1", supabaseUid: "auth-1" },
      {
        deleteAuthUser: async () => ({
          ok: false,
          error: "Account deletion is not configured yet.",
        }),
        eraseData,
      },
    );

    expect(result).toEqual({
      ok: false,
      error: "Account deletion is not configured yet.",
    });
    expect(eraseData).not.toHaveBeenCalled();
  });
});
