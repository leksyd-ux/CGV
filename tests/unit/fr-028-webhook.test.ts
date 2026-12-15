import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const WEBHOOK_URL = "http://localhost/api/webhooks/flutterwave";
const EXPECTED_HASH = "expected-hash";

async function callRoute(headers: Record<string, string>): Promise<number> {
  const { POST } = await import("@/app/api/webhooks/flutterwave/route");
  const request = new Request(WEBHOOK_URL, {
    method: "POST",
    body: JSON.stringify({ event: "charge.completed" }),
    headers,
  });
  const response = await POST(request);
  return response.status;
}

describe("FR-028, R9 Flutterwave webhook signature gate", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@localhost:5432/test");
    vi.stubEnv("DIRECT_URL", "postgresql://user:pass@localhost:5432/test");
    vi.stubEnv("FLUTTERWAVE_WEBHOOK_HASH", EXPECTED_HASH);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("FR-028 rejects a missing signature with 401", async () => {
    expect(await callRoute({})).toBe(401);
  });

  it("FR-028 rejects a wrong signature with 401", async () => {
    expect(await callRoute({ "verif-hash": "wrong-hash" })).toBe(401);
  });

  it("R9 accepts a valid signature and rejects a payload without a transaction id", async () => {
    expect(await callRoute({ "verif-hash": EXPECTED_HASH })).toBe(400);
  });
});
