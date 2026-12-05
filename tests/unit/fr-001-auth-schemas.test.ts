import { describe, expect, it } from "vitest";
import {
  emailPasswordSchema,
  nigerianPhoneSchema,
  verifyPhoneOtpSchema,
} from "@/features/auth/schemas";

describe("FR-001 and FR-002 auth schemas", () => {
  it("FR-001 accepts valid email and strong password including special characters", () => {
    const parsed = emailPasswordSchema.safeParse({
      email: "adaeze@example.com",
      password: "correct horse! 2026#",
    });
    expect(parsed.success).toBe(true);
  });

  it("FR-001 rejects short passwords under 8 characters", () => {
    const parsed = emailPasswordSchema.safeParse({
      email: "adaeze@example.com",
      password: "short",
    });
    expect(parsed.success).toBe(false);
  });

  it("FR-002 accepts +234 Nigerian phone numbers and rejects others", () => {
    expect(nigerianPhoneSchema.safeParse("+2348012345678").success).toBe(true);
    expect(nigerianPhoneSchema.safeParse("08012345678").success).toBe(false);
    expect(nigerianPhoneSchema.safeParse("+14155551234").success).toBe(false);
  });

  it("FR-002 validates 6-digit OTP verification payload", () => {
    expect(
      verifyPhoneOtpSchema.safeParse({
        phone: "+2348012345678",
        code: "123456",
      }).success,
    ).toBe(true);
    expect(
      verifyPhoneOtpSchema.safeParse({ phone: "+2348012345678", code: "12345" })
        .success,
    ).toBe(false);
  });
});
