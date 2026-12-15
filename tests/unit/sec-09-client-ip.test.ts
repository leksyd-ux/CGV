import { describe, expect, it } from "vitest";
import { resolveClientIp, type HeaderReader } from "@/lib/client-ip";

function headersOf(values: Record<string, string>): HeaderReader {
  const lower = new Map(
    Object.entries(values).map(([key, value]) => [key.toLowerCase(), value]),
  );
  return {
    get: (name: string) => lower.get(name.toLowerCase()) ?? null,
  };
}

describe("SEC-09 client IP resolution", () => {
  it("prefers the platform-set x-real-ip", () => {
    const ip = resolveClientIp(
      headersOf({
        "x-real-ip": "198.51.100.7",
        "x-forwarded-for": "1.2.3.4, 198.51.100.7",
      }),
    );
    expect(ip).toBe("198.51.100.7");
  });

  it("uses the nearest proxy hop, not a client-supplied left-most value", () => {
    const ip = resolveClientIp(
      headersOf({ "x-forwarded-for": "6.6.6.6, 203.0.113.9" }),
    );
    expect(ip).toBe("203.0.113.9");
  });

  it("falls back to unknown when no IP headers are present", () => {
    expect(resolveClientIp(headersOf({}))).toBe("unknown");
  });
});
