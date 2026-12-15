import { Prisma } from "@prisma/client";
import { db } from "@/server/db/client";

export type WindowWithCapacity = {
  id: string;
  label: string;
  startTime: Date;
  endTime: Date;
  capacity: number;
  reserved: number;
};

export async function findWindowForZone(input: {
  windowId: string;
  zoneId: string;
}): Promise<{ id: string; label: string } | null> {
  return db.deliveryWindow.findFirst({
    where: {
      id: input.windowId,
      zoneId: input.zoneId,
      isActive: true,
    },
    select: { id: true, label: true },
  });
}

export async function listZoneWindowsForDate(
  zoneId: string,
  date: Date,
): Promise<WindowWithCapacity[]> {
  const windows = await db.deliveryWindow.findMany({
    where: { zoneId, isActive: true },
    select: {
      id: true,
      label: true,
      startTime: true,
      endTime: true,
      capacities: {
        where: { date },
        select: { capacity: true, reserved: true },
        take: 1,
      },
    },
    orderBy: { startTime: "asc" },
  });

  return windows.map((window) => {
    const capacity = window.capacities[0];
    return {
      id: window.id,
      label: window.label,
      startTime: window.startTime,
      endTime: window.endTime,
      capacity: capacity?.capacity ?? 0,
      reserved: capacity?.reserved ?? 0,
    };
  });
}

/**
 * R14, R15: reserve one slot only if capacity remains. The conditional update
 * runs in the database so two checkouts cannot take the last slot.
 */
export async function reserveWindowCapacity(
  tx: Prisma.TransactionClient,
  input: { windowId: string; date: Date },
): Promise<boolean> {
  const rows = await tx.$queryRaw<Array<{ id: string }>>(Prisma.sql`
    UPDATE "DeliveryWindowCapacity"
    SET "reserved" = "reserved" + 1
    WHERE "windowId" = ${input.windowId}::uuid
      AND "date" = ${input.date}::date
      AND "reserved" < "capacity"
    RETURNING "id"
  `);
  return rows.length === 1;
}

/** R14, MON-24: release a reserved slot when a hold expires or an order fails. */
export async function releaseWindowCapacity(
  tx: Prisma.TransactionClient,
  input: { windowId: string; date: Date },
): Promise<void> {
  await tx.$executeRaw(Prisma.sql`
    UPDATE "DeliveryWindowCapacity"
    SET "reserved" = GREATEST("reserved" - 1, 0)
    WHERE "windowId" = ${input.windowId}::uuid
      AND "date" = ${input.date}::date
  `);
}
