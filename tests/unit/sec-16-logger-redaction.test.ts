import { describe, expect, it, vi } from "vitest";
import { logger } from "@/server/logger";

function captureStdout(fn: () => void): string {
  const chunks: string[] = [];
  const spy = vi
    .spyOn(process.stdout, "write")
    .mockImplementation((chunk: string | Uint8Array): boolean => {
      chunks.push(
        typeof chunk === "string" ? chunk : Buffer.from(chunk).toString(),
      );
      return true;
    });
  try {
    fn();
  } finally {
    spy.mockRestore();
  }
  return chunks.join("");
}

describe("SEC-16, R37 logger redaction", () => {
  it("redacts email and secrets and masks phone numbers", () => {
    const output = captureStdout(() =>
      logger.warn("test.event", {
        email: "customer@example.com",
        password: "hunter2",
        phone: "+2348012345678",
      }),
    );

    expect(output).not.toContain("customer@example.com");
    expect(output).not.toContain("hunter2");
    expect(output).not.toContain("+2348012345678");
    expect(output).toContain("[REDACTED]");
    expect(output).toContain("***5678");
  });
});
