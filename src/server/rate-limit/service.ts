import type { RateLimit } from "@prisma/client";
import {
  deleteRateLimitByKey,
  findRateLimitByKey,
  upsertRateLimitEntry,
} from "@/server/db/rate-limit-repository";
import type { Result } from "@/lib/result";

// FR-003, R33, R34, SEC-07, SEC-08, SEC-09:
// Serverless-safe rate limit counters backed by the RateLimit table.
const LOGIN_IP_WINDOW_MS = 60 * 1000;
const LOGIN_IP_MAX = 10;

const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const FAILURE_MAX = 5;
const FAILURE_LOCK_MS = 30 * 60 * 1000;

const OTP_SEND_WINDOW_MS = 60 * 60 * 1000;
const OTP_SEND_MAX = 3;

export type RateLimitStore = {
  findByKey: (key: string) => Promise<RateLimit | null>;
  upsert: (input: {
    key: string;
    count: number;
    windowStart: Date;
    blockedUntil: Date | null;
  }) => Promise<RateLimit>;
  deleteByKey: (key: string) => Promise<void>;
};

const defaultStore: RateLimitStore = {
  findByKey: findRateLimitByKey,
  upsert: upsertRateLimitEntry,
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
  const existing = await store.findByKey(key);
  const windowExpired =
    !existing || now.getTime() - existing.windowStart.getTime() >= windowMs;

  if (
    existing?.blockedUntil &&
    existing.blockedUntil.getTime() > now.getTime()
  ) {
    return { ok: false, error: blockMessage };
  }

  const nextCount = windowExpired ? 1 : existing.count + 1;
  const windowStart = windowExpired ? now : existing.windowStart;

  if (nextCount > maxCount) {
    await store.upsert({
      key,
      count: nextCount,
      windowStart,
      blockedUntil: new Date(windowStart.getTime() + windowMs),
    });
    return { ok: false, error: blockMessage };
  }

  await store.upsert({
    key,
    count: nextCount,
    windowStart,
    blockedUntil: null,
  });

  return { ok: true, data: { remaining: maxCount - nextCount } };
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
  const existing = await store.findByKey(key);
  const windowExpired =
    !existing ||
    now.getTime() - existing.windowStart.getTime() >= FAILURE_WINDOW_MS;

  const count = windowExpired ? 1 : existing.count + 1;
  const windowStart = windowExpired ? now : existing.windowStart;
  const blockedUntil =
    count >= FAILURE_MAX ? new Date(now.getTime() + FAILURE_LOCK_MS) : null;

  await store.upsert({ key, count, windowStart, blockedUntil });
  return { count, blockedUntil };
}

export async function clearAuthFailures(
  scope: "login" | "otp",
  identifier: string,
  store = defaultStore,
): Promise<void> {
  await store.deleteByKey(`fail_${scope}:${identifier}`);
}
