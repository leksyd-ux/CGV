import { Prisma, type RateLimit } from "@prisma/client";
import { db } from "@/server/db/client";

export type RateLimitAdvance = {
  key: string;
  // null means "create the row"; otherwise the values read before this attempt.
  expectedWindowStart: Date | null;
  expectedCount: number;
  next: {
    count: number;
    windowStart: Date;
    blockedUntil: Date | null;
  };
};

export async function findRateLimitByKey(
  key: string,
): Promise<RateLimit | null> {
  return db.rateLimit.findUnique({ where: { key } });
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

/**
 * Apply a counter change only if the stored row still matches what the caller
 * read. Returns false when another request advanced it first, so the caller can
 * retry. This closes the read-then-write race without raw SQL (R34, FR-003).
 */
export async function tryAdvanceRateLimit(
  input: RateLimitAdvance,
): Promise<boolean> {
  if (input.expectedWindowStart === null) {
    try {
      await db.rateLimit.create({
        data: {
          key: input.key,
          count: input.next.count,
          windowStart: input.next.windowStart,
          blockedUntil: input.next.blockedUntil,
        },
      });
      return true;
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        return false;
      }
      throw error;
    }
  }

  const result = await db.rateLimit.updateMany({
    where: {
      key: input.key,
      count: input.expectedCount,
      windowStart: input.expectedWindowStart,
    },
    data: {
      count: input.next.count,
      windowStart: input.next.windowStart,
      blockedUntil: input.next.blockedUntil,
    },
  });
  return result.count === 1;
}

export async function deleteRateLimitByKey(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}
