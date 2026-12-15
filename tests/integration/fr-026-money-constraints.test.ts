import { randomUUID } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";

const TEST_PREFIX = "constraint-test-";

describe("FR-026, R1, R13, R14 database check constraints", () => {
  afterEach(async () => {
    await db.deliveryZone.deleteMany({
      where: { name: { startsWith: TEST_PREFIX } },
    });
    await db.rateLimit.deleteMany({
      where: { key: { startsWith: TEST_PREFIX } },
    });
  });

  it("FR-026 rejects a negative money amount (DeliveryZone.feeKobo)", async () => {
    await expect(
      db.deliveryZone.create({
        data: { name: `${TEST_PREFIX}${randomUUID()}`, feeKobo: -1 },
      }),
    ).rejects.toThrow();
  });

  it("R34 rejects a negative rate-limit counter", async () => {
    await expect(
      db.rateLimit.create({
        data: {
          key: `${TEST_PREFIX}${randomUUID()}`,
          count: -1,
          windowStart: new Date(),
        },
      }),
    ).rejects.toThrow();
  });
});
