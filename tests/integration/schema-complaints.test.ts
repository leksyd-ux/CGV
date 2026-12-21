import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";

function randomCode(): string {
  return randomBytes(6).toString("hex").toUpperCase();
}

describe("C2 schema constraints for complaints", () => {
  const createdUserIds: string[] = [];

  afterEach(async () => {
    if (createdUserIds.length > 0) {
      await db.user.deleteMany({
        where: { id: { in: createdUserIds.splice(0) } },
      });
    }
  });

  it("enforces unique User.displayId", async () => {
    const sharedDisplayId = randomCode();
    const first = await db.user.create({
      data: {
        supabaseUid: randomUUID(),
        email: `c2-a-${randomUUID()}@example.com`,
        displayId: sharedDisplayId,
      },
      select: { id: true },
    });
    createdUserIds.push(first.id);

    await expect(
      db.user.create({
        data: {
          supabaseUid: randomUUID(),
          email: `c2-b-${randomUUID()}@example.com`,
          displayId: sharedDisplayId,
        },
        select: { id: true },
      }),
    ).rejects.toThrow();
  });

  it("defaults User.isComplaintHandler to false", async () => {
    const user = await db.user.create({
      data: {
        supabaseUid: randomUUID(),
        email: `c2-flag-${randomUUID()}@example.com`,
        displayId: randomCode(),
      },
      select: { id: true, isComplaintHandler: true },
    });
    createdUserIds.push(user.id);

    expect(user.isComplaintHandler).toBe(false);
  });
});
