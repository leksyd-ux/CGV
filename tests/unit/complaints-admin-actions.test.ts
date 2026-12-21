import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCurrentUserSessionMock,
  claimComplaintAtomicallyMock,
  recordComplaintDecisionMock,
  setComplaintHandlerFlagMock,
  revalidatePathMock,
} = vi.hoisted(() => ({
  getCurrentUserSessionMock: vi.fn(),
  claimComplaintAtomicallyMock: vi.fn(),
  recordComplaintDecisionMock: vi.fn(),
  setComplaintHandlerFlagMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("@/server/auth/session", () => ({
  getCurrentUserSession: getCurrentUserSessionMock,
}));

vi.mock("@/features/complaints/repository", () => ({
  claimComplaintAtomically: claimComplaintAtomicallyMock,
  createRefundClaim: vi.fn(),
  recordComplaintDecision: recordComplaintDecisionMock,
  setComplaintHandlerFlag: setComplaintHandlerFlagMock,
}));

import {
  claimComplaintAction,
  decideComplaintAction,
  toggleComplaintHandlerAction,
} from "@/features/complaints/actions";

const CLAIM_ID = "00000000-0000-4000-8000-000000000010";
const TARGET_USER_ID = "00000000-0000-4000-8000-000000000020";

describe("C4 admin complaint authorization and decisions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R30 rejects non-designated ADMIN from claiming complaints", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      isComplaintHandler: false,
    });

    const result = await claimComplaintAction({ claimId: CLAIM_ID });
    expect(result.ok).toBe(false);
    expect(claimComplaintAtomicallyMock).not.toHaveBeenCalled();
  });

  it("allows designated ADMIN to claim and surfaces Already claimed on race", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "admin-2",
      role: "ADMIN",
      isComplaintHandler: true,
    });
    claimComplaintAtomicallyMock.mockResolvedValue({
      ok: false,
      error: "Already claimed",
    });

    const result = await claimComplaintAction({ claimId: CLAIM_ID });
    expect(result).toEqual({ ok: false, error: "Already claimed" });
  });

  it("requires written reason and partial amount for APPROVE_PARTIAL", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "super-1",
      role: "SUPER_ADMIN",
      isComplaintHandler: true,
    });

    const missingAmount = await decideComplaintAction({
      claimId: CLAIM_ID,
      decision: "APPROVE_PARTIAL",
      reason: "Partial refund approved.",
    });
    expect(missingAmount.ok).toBe(false);
    expect(recordComplaintDecisionMock).not.toHaveBeenCalled();

    const missingReason = await decideComplaintAction({
      claimId: CLAIM_ID,
      decision: "REJECT",
      reason: "",
    });
    expect(missingReason.ok).toBe(false);
    expect(recordComplaintDecisionMock).not.toHaveBeenCalled();
  });

  it("D-C8 restricts granting isComplaintHandler to SUPER_ADMIN only", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
      isComplaintHandler: true,
    });

    const denied = await toggleComplaintHandlerAction({
      userId: TARGET_USER_ID,
      isComplaintHandler: true,
    });
    expect(denied.ok).toBe(false);
    expect(setComplaintHandlerFlagMock).not.toHaveBeenCalled();

    getCurrentUserSessionMock.mockResolvedValue({
      id: "super-1",
      role: "SUPER_ADMIN",
      isComplaintHandler: true,
    });
    setComplaintHandlerFlagMock.mockResolvedValue({
      ok: true,
      data: { isComplaintHandler: true },
    });

    const allowed = await toggleComplaintHandlerAction({
      userId: TARGET_USER_ID,
      isComplaintHandler: true,
    });
    expect(allowed).toEqual({ ok: true, data: { isComplaintHandler: true } });
  });
});
