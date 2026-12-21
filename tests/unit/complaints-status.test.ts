import { describe, expect, it } from "vitest";
import {
  addBusinessDays,
  customerStatusLabel,
  detectImageMimeType,
  generateOpaqueCode,
  isWithinClaimWindow,
} from "@/features/complaints/status";

describe("D-C5 complaint customer status mapping", () => {
  it("maps every ClaimStatus value to the exact customer label", () => {
    expect(customerStatusLabel("SUBMITTED")).toBe("Under review");
    expect(customerStatusLabel("ASSESSED")).toBe("Under review");
    expect(customerStatusLabel("IN_REVIEW")).toBe("Under review");
    expect(customerStatusLabel("MORE_EVIDENCE_REQUESTED")).toBe("Under review");
    expect(customerStatusLabel("APPROVED")).toBe("Approved");
    expect(customerStatusLabel("PARTIALLY_APPROVED")).toBe("Approved");
    expect(customerStatusLabel("REJECTED")).toBe("Rejected");
    expect(customerStatusLabel("CLOSED", "APPROVE_FULL")).toBe("Approved");
    expect(customerStatusLabel("CLOSED", "APPROVE_PARTIAL")).toBe("Approved");
    expect(customerStatusLabel("CLOSED", "REJECT")).toBe("Rejected");
    expect(customerStatusLabel("CLOSED", null)).toBe("Rejected");
  });

  it("generates random 12-character uppercase hex opaque codes", () => {
    const a = generateOpaqueCode();
    const b = generateOpaqueCode();
    expect(a).toMatch(/^[0-9A-F]{12}$/);
    expect(b).toMatch(/^[0-9A-F]{12}$/);
    expect(a).not.toBe(b);
  });

  it("excludes weekends and configured public holidays when computing business days", () => {
    // Friday 2026-12-18 + 5 business days = Friday 2026-12-25 (skipping Sat/Sun)
    const friday = new Date("2026-12-18T10:00:00.000Z");
    const noHoliday = addBusinessDays(friday, 5, new Set());
    expect(noHoliday.toISOString().slice(0, 10)).toBe("2026-12-25");

    // With 2026-12-25 as a holiday, pushes to Monday 2026-12-28
    const withHoliday = addBusinessDays(friday, 5, new Set(["2026-12-25"]));
    expect(withHoliday.toISOString().slice(0, 10)).toBe("2026-12-28");
  });

  it("enforces the 48-hour claim window (A-32)", () => {
    const base = new Date("2026-12-18T10:00:00.000Z");
    expect(
      isWithinClaimWindow(base, new Date("2026-12-20T09:59:00.000Z")),
    ).toBe(true);
    expect(
      isWithinClaimWindow(base, new Date("2026-12-20T10:01:00.000Z")),
    ).toBe(false);
  });

  it("validates image magic bytes rather than filenames (UPL-08)", () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const fake = new Uint8Array([
      0x3c, 0x73, 0x63, 0x72, 0x69, 0x70, 0x74, 0x3e, 0, 0, 0, 0,
    ]);
    expect(detectImageMimeType(jpeg)).toBe("image/jpeg");
    expect(detectImageMimeType(png)).toBe("image/png");
    expect(detectImageMimeType(fake)).toBeNull();
  });
});
