import { describe, expect, it } from "vitest";
import {
  emailPasswordSchema,
  forgotPasswordSchema,
  nigerianPhoneSchema,
  resetPasswordSchema,
  signInSchema,
  verifyPhoneOtpSchema,
} from "@/features/auth/schemas";
import { resolveAppOrigin, sanitizeNextPath } from "@/lib/app-url";

describe("FR-001 and FR-002 auth schemas", () => {
  it("FR-001 accepts valid email and strong password including special characters", () => {
    const parsed = emailPasswordSchema.safeParse({
      email: "adaeze@example.com",
      password: "Correct horse! 2026#",
    });
    expect(parsed.success).toBe(true);
  });

  it("FR-001 requires capital, small, number, and special characters", () => {
    const email = "adaeze@example.com";
    expect(
      emailPasswordSchema.safeParse({ email, password: "nouppercase1!" })
        .success,
    ).toBe(false);
    expect(
      emailPasswordSchema.safeParse({ email, password: "NOLOWERCASE1!" })
        .success,
    ).toBe(false);
    expect(
      emailPasswordSchema.safeParse({ email, password: "NoNumber!" }).success,
    ).toBe(false);
    expect(
      emailPasswordSchema.safeParse({ email, password: "NoSpecial1" }).success,
    ).toBe(false);
    expect(
      emailPasswordSchema.safeParse({ email, password: "GoodPass1!" }).success,
    ).toBe(true);
  });

  it("FR-001 lowercases email addresses before they reach the service", () => {
    expect(
      emailPasswordSchema.parse({
        email: "Adaeze@Example.COM",
        password: "GoodPass1!",
      }).email,
    ).toBe("adaeze@example.com");
    expect(signInSchema.parse({ email: "A@B.COM", password: "x" }).email).toBe(
      "a@b.com",
    );
    expect(forgotPasswordSchema.parse({ email: "A@B.COM" }).email).toBe(
      "a@b.com",
    );
  });

  it("FR-001 rejects short passwords under 8 characters", () => {
    const parsed = emailPasswordSchema.safeParse({
      email: "adaeze@example.com",
      password: "short",
    });
    expect(parsed.success).toBe(false);
  });

  it("FR-001 blocks plus-addressed emails at sign-up but still allows sign-in", () => {
    const signUp = emailPasswordSchema.safeParse({
      email: "franco+001@gmail.com",
      password: "Long enough 2026!",
    });
    expect(signUp.success).toBe(false);

    expect(
      emailPasswordSchema.safeParse({
        email: "franco@gmail.com",
        password: "Long enough 2026!",
      }).success,
    ).toBe(true);

    expect(
      signInSchema.safeParse({
        email: "franco+001@gmail.com",
        password: "existing-password",
      }).success,
    ).toBe(true);
  });

  it("FR-001 validates forgot-password and matching reset-password payloads", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "adaeze@example.com" }).success,
    ).toBe(true);
    expect(
      resetPasswordSchema.safeParse({
        password: "New password 2026!",
        confirmPassword: "different password",
      }).success,
    ).toBe(false);
    expect(
      resetPasswordSchema.safeParse({
        password: "New password 2026!",
        confirmPassword: "New password 2026!",
      }).success,
    ).toBe(true);
  });

  it("FR-001 resolves app origin from env or request headers and rejects unsafe next paths", () => {
    expect(
      resolveAppOrigin({
        configuredUrl: "https://cgv.example.com/",
        host: "localhost:3100",
      }),
    ).toBe("https://cgv.example.com");

    expect(
      resolveAppOrigin({
        host: "localhost:3100",
      }),
    ).toBe("http://localhost:3100");

    expect(
      resolveAppOrigin({
        forwardedProto: "https",
        forwardedHost: "preview.cgv.example.com",
      }),
    ).toBe("https://preview.cgv.example.com");

    expect(sanitizeNextPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeNextPath("https://evil.com")).toBeNull();
    expect(sanitizeNextPath("//evil.com")).toBeNull();
    expect(sanitizeNextPath("/\\evil.com")).toBeNull();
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
