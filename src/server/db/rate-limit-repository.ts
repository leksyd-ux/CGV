import type { RateLimit } from "@prisma/client";
import { db } from "@/server/db/client";

export async function findRateLimitByKey(
  key: string,
): Promise<RateLimit | null> {
  return db.rateLimit.findUnique({ where: { key } });
}

export async function upsertRateLimitEntry(input: {
  key: string;
  count: number;
  windowStart: Date;
  blockedUntil: Date | null;
}): Promise<RateLimit> {
  return db.rateLimit.upsert({
    where: { key: input.key },
    update: {
      count: input.count,
      windowStart: input.windowStart,
      blockedUntil: input.blockedUntil,
    },
    create: {
      key: input.key,
      count: input.count,
      windowStart: input.windowStart,
      blockedUntil: input.blockedUntil,
    },
  });
}

export async function deleteRateLimitByKey(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}
