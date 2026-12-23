import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireCustomerSessionMock,
  findPaymentByTxRefMock,
  createFlutterwaveGatewayMock,
  verifyTransactionMock,
  confirmOrderPaymentMock,
  markPaymentFailedMock,
  writeAuditBestEffortMock,
} = vi.hoisted(() => ({
  requireCustomerSessionMock: vi.fn(),
  findPaymentByTxRefMock: vi.fn(),
  createFlutterwaveGatewayMock: vi.fn(),
  verifyTransactionMock: vi.fn(),
  confirmOrderPaymentMock: vi.fn(),
  markPaymentFailedMock: vi.fn(),
  writeAuditBestEffortMock: vi.fn(),
}));

vi.mock("@/server/auth/session", () => ({
  requireCustomerSession: requireCustomerSessionMock,
}));

vi.mock("@/server/db/order-repository", () => ({
  findPaymentByTxRef: findPaymentByTxRefMock,
  confirmOrderPayment: confirmOrderPaymentMock,
  markPaymentFailed: markPaymentFailedMock,
}));

vi.mock("@/server/payments/flutterwave/fetch-gateway", () => ({
  createFlutterwaveGateway: createFlutterwaveGatewayMock,
}));

vi.mock("@/server/audit/write", () => ({
  writeAuditBestEffort: writeAuditBestEffortMock,
}));

vi.mock("@/config/env", () => ({
  getServerEnv: () => ({ FLUTTERWAVE_SECRET_KEY: "test-key" }),
}));

import { GET } from "@/app/(customer)/checkout/return/route";

function redirectPath(response: Response): string {
  const location = response.headers.get("location") ?? "";
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
}

describe("FR-024, R8 Flutterwave checkout return handler", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createFlutterwaveGatewayMock.mockReturnValue({
      verifyTransaction: verifyTransactionMock,
    });
    markPaymentFailedMock.mockResolvedValue(true);
  });

  it("R30 redirects unauthenticated callers to /sign-in", async () => {
    requireCustomerSessionMock.mockRejectedValue(new Error("unauthorized"));

    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3000/checkout/return?status=cancelled&tx_ref=KP-1&transaction_id=1",
      ),
    );

    expect(response.status).toBe(303);
    expect(redirectPath(response)).toBe("/sign-in");
  });

  it("redirects cancelled payments to the order page", async () => {
    requireCustomerSessionMock.mockResolvedValue({ id: "user-1" });
    findPaymentByTxRefMock.mockResolvedValue({
      id: "pay-1",
      amountKobo: 100000,
      orderId: "order-1",
      userId: "user-1",
    });
    verifyTransactionMock.mockResolvedValue({
      ok: true,
      data: {
        status: "failed",
        txRef: "KP-1",
        amountKobo: 100000,
        transactionId: "999",
      },
    });

    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3000/checkout/return?status=cancelled&tx_ref=KP-1&transaction_id=999",
      ),
    );

    expect(response.status).toBe(303);
    expect(redirectPath(response)).toBe("/orders/order-1?payment=pending");
    expect(confirmOrderPaymentMock).not.toHaveBeenCalled();
  });

  it("verifies and confirms only the signed-in customer's own order", async () => {
    requireCustomerSessionMock.mockResolvedValue({ id: "user-1" });
    findPaymentByTxRefMock.mockResolvedValue({
      id: "pay-1",
      amountKobo: 100000,
      orderId: "order-1",
      userId: "user-1",
    });
    verifyTransactionMock.mockResolvedValue({
      ok: true,
      data: {
        status: "successful",
        txRef: "KP-123",
        amountKobo: 100000,
        transactionId: "999",
      },
    });
    confirmOrderPaymentMock.mockResolvedValue({ ok: true });

    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3000/checkout/return?status=successful&tx_ref=KP-123&transaction_id=999",
      ),
    );

    expect(findPaymentByTxRefMock).toHaveBeenCalledWith("KP-123");
    expect(verifyTransactionMock).toHaveBeenCalledWith("999");
    expect(confirmOrderPaymentMock).toHaveBeenCalledWith(
      expect.objectContaining({ paymentId: "pay-1", transactionId: "999" }),
    );
    expect(response.status).toBe(303);
    expect(redirectPath(response)).toBe("/dashboard");
  });

  it("falls back to /orders when the referenced order does not belong to the user", async () => {
    requireCustomerSessionMock.mockResolvedValue({ id: "user-1" });
    findPaymentByTxRefMock.mockResolvedValue({
      id: "pay-1",
      amountKobo: 100000,
      orderId: "order-1",
      userId: "user-2",
    });

    const response = await GET(
      new NextRequest(
        "http://127.0.0.1:3000/checkout/return?status=completed&tx_ref=KP-other&transaction_id=1",
      ),
    );

    expect(response.status).toBe(303);
    expect(redirectPath(response)).toBe("/dashboard");
    expect(verifyTransactionMock).not.toHaveBeenCalled();
  });
});
