import type { RateLimit } from "@prisma/client";
import { describe, expect, it } from "vitest";
import {
  checkAuthFailureLock,
  consumeLoginIpQuota,
  consumeSignupIpQuota,
  recordAuthFailure,
  type RateLimitStore,
} from "@/server/rate-limit/service";
import type { RateLimitAdvance } from "@/server/db/rate-limit-repository";

function clone(row: RateLimit): RateLimit {
  return {
    ...row,
    windowStart: new Date(row.windowStart),
    blockedUntil: row.blockedUntil ? new Date(row.blockedUntil) : null,
  };
}

class InMemoryRateLimitStore implements RateLimitStore {
  rows = new Map<string, RateLimit>();

  async findByKey(key: string): Promise<RateLimit | null> {
    const row = this.rows.get(key);
    return row ? clone(row) : null;
  }

  async tryAdvance(input: RateLimitAdvance): Promise<boolean> {
    const current = this.rows.get(input.key);

    if (input.expectedWindowStart === null) {
      if (current) return false;
      this.rows.set(input.key, {
        id: input.key,
        key: input.key,
        count: input.next.count,
        windowStart: new Date(input.next.windowStart),
        blockedUntil: input.next.blockedUntil
          ? new Date(input.next.blockedUntil)
          : null,
        updatedAt: new Date(),
      });
      return true;
    }

    if (!current) return false;
    if (
      current.count !== input.expectedCount ||
      current.windowStart.getTime() !== input.expectedWindowStart.getTime()
    ) {
      return false;
    }

    this.rows.set(input.key, {
      ...current,
      count: input.next.count,
      windowStart: new Date(input.next.windowStart),
      blockedUntil: input.next.blockedUntil
        ? new Date(input.next.blockedUntil)
        : null,
    });
    return true;
  }

  async deleteByKey(key: string): Promise<void> {
    this.rows.delete(key);
  }
}

describe("FR-003, R34 atomic rate-limit counters", () => {
  it("FR-003 does not lose increments under 10 concurrent login attempts", async () => {
    const store = new InMemoryRateLimitStore();
    const now = new Date("2026-12-05T12:00:00.000Z");

    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        consumeLoginIpQuota("203.0.113.10", now, store),
      ),
    );

    expect(results.every((res) => res.ok)).toBe(true);
    expect(store.rows.get("login_ip:203.0.113.10")?.count).toBe(10);

    const eleventh = await consumeLoginIpQuota("203.0.113.10", now, store);
    expect(eleventh.ok).toBe(false);
  });

  it("FR-003 limits sign-ups to 5 per IP per hour and resets after the window", async () => {
    const store = new InMemoryRateLimitStore();
    const now = new Date("2026-12-05T13:00:00.000Z");
    const ip = "203.0.113.20";

    for (let i = 0; i < 5; i += 1) {
      const quota = await consumeSignupIpQuota(ip, now, store);
      expect(quota.ok).toBe(true);
    }

    const sixth = await consumeSignupIpQuota(ip, now, store);
    expect(sixth.ok).toBe(false);
    expect(store.rows.get(`signup_ip:${ip}`)?.blockedUntil).not.toBeNull();

    const stillBlocked = await consumeSignupIpQuota(
      ip,
      new Date(now.getTime() + 30 * 60 * 1000),
      store,
    );
    expect(stillBlocked.ok).toBe(false);

    const afterWindow = await consumeSignupIpQuota(
      ip,
      new Date(now.getTime() + 60 * 60 * 1000 + 1),
      store,
    );
    expect(afterWindow.ok).toBe(true);
  });

  it("FR-003 records 5 concurrent failures then locks the identifier", async () => {
    const store = new InMemoryRateLimitStore();
    const now = new Date("2026-12-05T12:05:00.000Z");

    await Promise.all(
      Array.from({ length: 5 }, () =>
        recordAuthFailure("login", "concurrent@example.com", now, store),
      ),
    );

    const row = store.rows.get("fail_login:concurrent@example.com");
    expect(row?.count).toBe(5);
    expect(row?.blockedUntil).not.toBeNull();

    const locked = await checkAuthFailureLock(
      "login",
      "concurrent@example.com",
      new Date(now.getTime() + 60 * 1000),
      store,
    );
    expect(locked.ok).toBe(false);
  });
});
