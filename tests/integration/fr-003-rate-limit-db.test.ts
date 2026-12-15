import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import {
  checkAuthFailureLock,
  clearAuthFailures,
  consumeLoginIpQuota,
  consumeOtpSendQuota,
  consumeSignupIpQuota,
  recordAuthFailure,
} from "@/server/rate-limit/service";

const TEST_PREFIXES = [
  "login_ip:test-ip-",
  "signup_ip:test-ip-",
  "otp_send:+23480999",
  "fail_login:test-",
  "fail_otp:+23480999",
];

describe("FR-003 RateLimit database enforcement", () => {
  afterEach(async () => {
    await db.rateLimit.deleteMany({
      where: {
        OR: TEST_PREFIXES.map((prefix) => ({ key: { startsWith: prefix } })),
      },
    });
  });

  it("FR-003 locks after 5 failed attempts within 15 minutes for 30 minutes", async () => {
    const id = "test-user@example.com";
    const start = new Date("2026-12-05T10:00:00.000Z");

    for (let i = 0; i < 4; i += 1) {
      const res = await recordAuthFailure(
        "login",
        id,
        new Date(start.getTime() + i * 1000),
      );
      expect(res.blockedUntil).toBeNull();
    }

    const fifth = await recordAuthFailure(
      "login",
      id,
      new Date(start.getTime() + 4000),
    );
    expect(fifth.blockedUntil).not.toBeNull();

    const lockedCheck = await checkAuthFailureLock(
      "login",
      id,
      new Date(start.getTime() + 10 * 60 * 1000),
    );
    expect(lockedCheck.ok).toBe(false);

    const unlockedCheck = await checkAuthFailureLock(
      "login",
      id,
      new Date(start.getTime() + 31 * 60 * 1000),
    );
    expect(unlockedCheck.ok).toBe(true);

    await clearAuthFailures("login", id);
  });

  it("FR-003 limits login attempts to 10 per IP per minute and OTP sends to 3 per hour", async () => {
    const now = new Date("2026-12-05T11:00:00.000Z");

    for (let i = 0; i < 10; i += 1) {
      const quota = await consumeLoginIpQuota("test-ip-1", now);
      expect(quota.ok).toBe(true);
    }
    const eleventh = await consumeLoginIpQuota("test-ip-1", now);
    expect(eleventh.ok).toBe(false);

    for (let i = 0; i < 3; i += 1) {
      const otpQuota = await consumeOtpSendQuota("+2348099900001", now);
      expect(otpQuota.ok).toBe(true);
    }
    const fourthOtp = await consumeOtpSendQuota("+2348099900001", now);
    expect(fourthOtp.ok).toBe(false);
  });

  it("FR-003 limits sign-ups to 5 per IP per hour", async () => {
    const now = new Date("2026-12-05T11:30:00.000Z");

    for (let i = 0; i < 5; i += 1) {
      const quota = await consumeSignupIpQuota("test-ip-2", now);
      expect(quota.ok).toBe(true);
    }

    const sixth = await consumeSignupIpQuota("test-ip-2", now);
    expect(sixth.ok).toBe(false);
  });
});
