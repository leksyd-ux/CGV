import type { RateLimit } from "@prisma/client";
import {
  deleteRateLimitByKey,
  findRateLimitByKey,
  tryAdvanceRateLimit,
  type RateLimitAdvance,
} from "@/server/db/rate-limit-repository";
import type { Result } from "@/lib/result";

// FR-003, R33, R34, SEC-07, SEC-08, SEC-09:
// Serverless-safe rate limit counters backed by the RateLimit table.
const LOGIN_IP_WINDOW_MS = 60 * 1000;
const LOGIN_IP_MAX = 10;

// Owner-selected anti-abuse cap on account creation (2026-12-11).
const SIGNUP_IP_WINDOW_MS = 60 * 60 * 1000;
const SIGNUP_IP_MAX = 5;

const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const FAILURE_MAX = 5;
const FAILURE_LOCK_MS = 30 * 60 * 1000;

export const MAX_AUTH_FAILURES = FAILURE_MAX;

const OTP_SEND_WINDOW_MS = 60 * 60 * 1000;
const OTP_SEND_MAX = 3;

const EMAIL_RESEND_WINDOW_MS = 60 * 60 * 1000;
const EMAIL_RESEND_MAX = 3;

// Bounded retries: worst case a contender loses once per successful peer
// increment (<= max quota), so this covers a full burst before failing closed.
const MAX_CAS_ATTEMPTS = 12;

export type RateLimitStore = {
  findByKey: (key: string) => Promise<RateLimit | null>;
  tryAdvance: (input: RateLimitAdvance) => Promise<boolean>;
  deleteByKey: (key: string) => Promise<void>;
};

const defaultStore: RateLimitStore = {
  findByKey: findRateLimitByKey,
  tryAdvance: tryAdvanceRateLimit,
  deleteByKey: deleteRateLimitByKey,
};

async function consumeFixedWindowQuota(
  key: string,
  maxCount: number,
  windowMs: number,
  blockMessage: string,
  now: Date,
  store: RateLimitStore,
): Promise<Result<{ remaining: number }>> {
  for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
    const existing = await store.findByKey(key);

    if (
      existing?.blockedUntil &&
      existing.blockedUntil.getTime() > now.getTime()
    ) {
      return { ok: false, error: blockMessage };
    }

    const windowExpired =
      !existing || now.getTime() - existing.windowStart.getTime() >= windowMs;
    const windowStart = windowExpired ? now : existing.windowStart;
    const nextCount = windowExpired ? 1 : existing.count + 1;
    const overLimit = nextCount > maxCount;

    const applied = await store.tryAdvance({
      key,
      expectedWindowStart: existing?.windowStart ?? null,
      expectedCount: existing?.count ?? 0,
      next: {
        count: nextCount,
        windowStart,
        blockedUntil: overLimit
          ? new Date(windowStart.getTime() + windowMs)
          : null,
      },
    });
    if (!applied) continue;

    if (overLimit) {
      return { ok: false, error: blockMessage };
    }

    return { ok: true, data: { remaining: maxCount - nextCount } };
  }

  // Could not settle under contention: fail closed on the quota.
  return { ok: false, error: blockMessage };
}

export async function consumeLoginIpQuota(
  ip: string,
  now = new Date(),
  store = defaultStore,
): Promise<Result<{ remaining: number }>> {
  return consumeFixedWindowQuota(
    `login_ip:${ip}`,
    LOGIN_IP_MAX,
    LOGIN_IP_WINDOW_MS,
    "Too many sign-in attempts. Wait one minute and try again.",
    now,
    store,
  );
}

export async function consumeSignupIpQuota(
  ip: string,
  now = new Date(),
  store = defaultStore,
): Promise<Result<{ remaining: number }>> {
  return consumeFixedWindowQuota(
    `signup_ip:${ip}`,
    SIGNUP_IP_MAX,
    SIGNUP_IP_WINDOW_MS,
    "Too many sign-up attempts. Please wait an hour and try again.",
    now,
    store,
  );
}

export async function consumeOtpSendQuota(
  phone: string,
  now = new Date(),
  store = defaultStore,
): Promise<Result<{ remaining: number }>> {
  return consumeFixedWindowQuota(
    `otp_send:${phone}`,
    OTP_SEND_MAX,
    OTP_SEND_WINDOW_MS,
    "Too many verification code requests. Try again in one hour.",
    now,
    store,
  );
}

export async function consumeEmailResendQuota(
  email: string,
  now = new Date(),
  store = defaultStore,
): Promise<Result<{ remaining: number }>> {
  return consumeFixedWindowQuota(
    `email_resend:${email}`,
    EMAIL_RESEND_MAX,
    EMAIL_RESEND_WINDOW_MS,
    "Too many confirmation emails. Try again in one hour.",
    now,
    store,
  );
}

/** Read-only attempt status for the verification UI. */
export async function getAuthFailureStatus(
  scope: "login" | "otp",
  identifier: string,
  store = defaultStore,
): Promise<{ count: number; blockedUntil: Date | null }> {
  const row = await store.findByKey(`fail_${scope}:${identifier}`);
  return {
    count: row?.count ?? 0,
    blockedUntil: row?.blockedUntil ?? null,
  };
}

export async function checkAuthFailureLock(
  scope: "login" | "otp",
  identifier: string,
  now = new Date(),
  store = defaultStore,
): Promise<Result<{ locked: false }>> {
  const existing = await store.findByKey(`fail_${scope}:${identifier}`);
  if (
    existing?.blockedUntil &&
    existing.blockedUntil.getTime() > now.getTime()
  ) {
    return {
      ok: false,
      error:
        "Too many failed attempts. Please wait 30 minutes before trying again.",
    };
  }
  return { ok: true, data: { locked: false } };
}

export async function recordAuthFailure(
  scope: "login" | "otp",
  identifier: string,
  now = new Date(),
  store = defaultStore,
): Promise<{ blockedUntil: Date | null; count: number }> {
  const key = `fail_${scope}:${identifier}`;

  for (let attempt = 0; attempt < MAX_CAS_ATTEMPTS; attempt += 1) {
    const existing = await store.findByKey(key);
    const windowExpired =
      !existing ||
      now.getTime() - existing.windowStart.getTime() >= FAILURE_WINDOW_MS;

    const count = windowExpired ? 1 : existing.count + 1;
    const windowStart = windowExpired ? now : existing.windowStart;
    const blockedUntil =
      count >= FAILURE_MAX ? new Date(now.getTime() + FAILURE_LOCK_MS) : null;

    const applied = await store.tryAdvance({
      key,
      expectedWindowStart: existing?.windowStart ?? null,
      expectedCount: existing?.count ?? 0,
      next: { count, windowStart, blockedUntil },
    });
    if (applied) {
      return { count, blockedUntil };
    }
  }

  const latest = await store.findByKey(key);
  return {
    count: latest?.count ?? 1,
    blockedUntil: latest?.blockedUntil ?? null,
  };
}

export async function clearAuthFailures(
  scope: "login" | "otp",
  identifier: string,
  store = defaultStore,
): Promise<void> {
  await store.deleteByKey(`fail_${scope}:${identifier}`);
}
