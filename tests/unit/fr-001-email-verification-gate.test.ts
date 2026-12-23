import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getCurrentUserSessionMock,
  placeOrderMock,
  createFlutterwaveGatewayMock,
} = vi.hoisted(() => ({
  getCurrentUserSessionMock: vi.fn(),
  placeOrderMock: vi.fn(),
  createFlutterwaveGatewayMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

vi.mock("@/server/auth/session", () => ({
  getCurrentUserSession: getCurrentUserSessionMock,
}));

vi.mock("@/features/checkout/order-service", () => ({
  placeOrder: placeOrderMock,
}));

vi.mock("@/server/payments/flutterwave/fetch-gateway", () => ({
  createFlutterwaveGateway: createFlutterwaveGatewayMock,
}));

import { createOrderAction } from "@/features/checkout/actions";
import { isEmailVerified } from "@/lib/email-verification";

const validOrderInput = {
  addressId: "8ec6f7b1-3d5f-4b8a-9f9c-0e4f8e6e1f2a",
  paymentMethod: "FLUTTERWAVE_CARD",
};

describe("FR-001 email verification gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createFlutterwaveGatewayMock.mockReturnValue({});
  });

  it("FR-001 treats only a Supabase confirmation timestamp as verified", () => {
    expect(isEmailVerified(null)).toBe(false);
    expect(isEmailVerified(undefined)).toBe(false);
    expect(isEmailVerified("2026-12-20T00:00:00.000Z")).toBe(true);
    expect(isEmailVerified(new Date("2026-12-20T00:00:00.000Z"))).toBe(true);
  });

  it("FR-001 rejects order creation on the server until email is verified", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "user-1",
      emailVerifiedAt: null,
    });

    const result = await createOrderAction(validOrderInput);

    expect(result).toEqual({
      ok: false,
      error: "Verify your email before placing an order.",
    });
    expect(placeOrderMock).not.toHaveBeenCalled();
  });

  it("FR-001 allows order creation after email is verified", async () => {
    getCurrentUserSessionMock.mockResolvedValue({
      id: "user-1",
      emailVerifiedAt: new Date("2026-12-20T00:00:00.000Z"),
    });
    placeOrderMock.mockResolvedValue({ ok: true, data: { id: "order-1" } });

    const result = await createOrderAction(validOrderInput);

    expect(result.ok).toBe(true);
    expect(placeOrderMock).toHaveBeenCalledOnce();
  });
});
