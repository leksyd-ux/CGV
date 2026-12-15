import { afterEach, describe, expect, it, vi } from "vitest";
import { createFlutterwaveGateway } from "@/server/payments/flutterwave/fetch-gateway";

const SECRET = "test-secret-key";
const BASE = "https://api.example.com/v3";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("FR-024 Flutterwave charge adapter", () => {
  it("FR-024 creates one charge with the order total converted from kobo", async () => {
    vi.stubEnv("FLUTTERWAVE_SECRET_KEY", SECRET);
    vi.stubEnv("FLUTTERWAVE_API_BASE", BASE);
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        status: "success",
        data: { link: "https://pay.example/1" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await createFlutterwaveGateway().createCharge({
      txRef: "KP-tx-1",
      amountKobo: 450_000,
      currency: "NGN",
      customerEmail: "adaeze@example.com",
      customerName: "Adaeze",
      redirectUrl: "https://app.example/orders",
    });

    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.data.paymentLink).toBe("https://pay.example/1");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${BASE}/payments`);
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${SECRET}`,
    );
    const body = JSON.parse(String(init.body)) as {
      amount: number;
      tx_ref: string;
      currency: string;
    };
    expect(body.amount).toBe(4500);
    expect(body.tx_ref).toBe("KP-tx-1");
    expect(body.currency).toBe("NGN");
  });

  it("FR-024 fails closed when Flutterwave is not configured", async () => {
    vi.stubEnv("FLUTTERWAVE_SECRET_KEY", "");
    const result = await createFlutterwaveGateway().createCharge({
      txRef: "KP-tx-1",
      amountKobo: 450_000,
      currency: "NGN",
      customerEmail: "adaeze@example.com",
      redirectUrl: "https://app.example/orders",
    });

    expect(result.ok).toBe(false);
  });

  it("FR-024 rejects a non-2xx charge response", async () => {
    vi.stubEnv("FLUTTERWAVE_SECRET_KEY", SECRET);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse({ status: "error" }, 500)),
    );

    const result = await createFlutterwaveGateway().createCharge({
      txRef: "KP-tx-1",
      amountKobo: 450_000,
      currency: "NGN",
      customerEmail: "adaeze@example.com",
      redirectUrl: "https://app.example/orders",
    });

    expect(result.ok).toBe(false);
  });
});

describe("FR-028 Flutterwave verification adapter", () => {
  it("FR-028 verifies the reference and converts the amount back to kobo", async () => {
    vi.stubEnv("FLUTTERWAVE_SECRET_KEY", SECRET);
    vi.stubEnv("FLUTTERWAVE_API_BASE", BASE);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          status: "success",
          data: {
            id: 12345,
            status: "successful",
            tx_ref: "KP-tx-1",
            amount: 4500,
          },
        }),
      ),
    );

    const result = await createFlutterwaveGateway().verifyTransaction("12345");

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({
        status: "successful",
        txRef: "KP-tx-1",
        amountKobo: 450_000,
        transactionId: "12345",
      });
    }
  });

  it("FR-028 treats an unknown provider status as pending", async () => {
    vi.stubEnv("FLUTTERWAVE_SECRET_KEY", SECRET);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse({
          status: "success",
          data: { id: 1, status: "weird", tx_ref: "KP-tx-1", amount: 4500 },
        }),
      ),
    );

    const result = await createFlutterwaveGateway().verifyTransaction("1");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.status).toBe("pending");
  });
});
