import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";

const createdTargetIds: string[] = [];

afterEach(async () => {
  await db.auditLog.deleteMany({
    where: { targetId: { in: createdTargetIds.splice(0) } },
  });
});

describe("SEC-23, R27 append-only audit trail", () => {
  it("SEC-23 writes a non-PII audit row", async () => {
    const targetId = randomUUID();
    createdTargetIds.push(targetId);

    await writeAudit({
      actorType: "USER",
      action: "ADDRESS_CREATED",
      targetType: "User",
      targetId,
      after: { count: 1 },
    });

    const row = await db.auditLog.findFirst({
      where: { targetId },
      select: { action: true, actorType: true, afterJson: true },
    });

    expect(row?.action).toBe("ADDRESS_CREATED");
    expect(row?.actorType).toBe("USER");
    expect(row?.afterJson).toEqual({ count: 1 });
  });

  it("SEC-23 rolls the audit row back with its transaction", async () => {
    const targetId = randomUUID();
    createdTargetIds.push(targetId);

    await expect(
      db.$transaction(async (tx) => {
        await writeAudit(
          {
            actorType: "SYSTEM",
            action: "AUTH_SIGNIN",
            targetType: "User",
            targetId,
          },
          tx,
        );
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");

    const row = await db.auditLog.findFirst({ where: { targetId } });
    expect(row).toBeNull();
  });
});
