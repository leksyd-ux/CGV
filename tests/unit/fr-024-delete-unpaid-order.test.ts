import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCurrentUserSessionMock,
  cancelUnpaidUserOrderMock,
  revalidatePathMock,
} = vi.hoisted(() => ({
  getCurrentUserSessionMock: vi.fn(),
  cancelUnpaidUserOrderMock: vi.fn(),
  revalidatePathMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("@/server/auth/session", () => ({
  getCurrentUserSession: getCurrentUserSessionMock,
}));

vi.mock("@/server/db/order-repository", () => ({
  cancelUnpaidUserOrder: cancelUnpaidUserOrderMock,
}));

import { deleteUnpaidOrderAction } from "@/features/orders/actions";

describe("Customer unpaid order removal action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("R30 requires an authenticated customer session", async () => {
    getCurrentUserSessionMock.mockResolvedValue(null);

    const result = await deleteUnpaidOrderAction({
      orderId: "00000000-0000-4000-8000-000000000001",
    });

    expect(result).toEqual({
      ok: false,
      error: "Please sign in to continue.",
    });
    expect(cancelUnpaidUserOrderMock).not.toHaveBeenCalled();
  });

  it("validates orderId as a UUID", async () => {
    getCurrentUserSessionMock.mockResolvedValue({ id: "user-1" });

    const result = await deleteUnpaidOrderAction({ orderId: "not-a-uuid" });

    expect(result.ok).toBe(false);
    expect(cancelUnpaidUserOrderMock).not.toHaveBeenCalled();
  });

  it("cancels an unpaid order and revalidates /orders", async () => {
    const orderId = "00000000-0000-4000-8000-000000000001";
    getCurrentUserSessionMock.mockResolvedValue({ id: "user-1" });
    cancelUnpaidUserOrderMock.mockResolvedValue({
      ok: true,
      orderNumber: "KP-ABC123",
    });

    const result = await deleteUnpaidOrderAction({ orderId });

    expect(cancelUnpaidUserOrderMock).toHaveBeenCalledWith({
      userId: "user-1",
      orderId,
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/orders");
    expect(revalidatePathMock).toHaveBeenCalledWith(`/orders/${orderId}`);
    expect(result).toEqual({ ok: true, data: { orderNumber: "KP-ABC123" } });
  });

  it("refuses deleting paid or confirmed orders", async () => {
    const orderId = "00000000-0000-4000-8000-000000000002";
    getCurrentUserSessionMock.mockResolvedValue({ id: "user-1" });
    cancelUnpaidUserOrderMock.mockResolvedValue({
      ok: false,
      reason: "already_paid",
    });

    const result = await deleteUnpaidOrderAction({ orderId });

    expect(result).toEqual({
      ok: false,
      error: "Paid or confirmed orders cannot be removed.",
    });
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
