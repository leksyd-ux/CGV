import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { reserveWindowCapacity } from "@/server/db/delivery-repository";

const createdZoneIds: string[] = [];
const createdWindowIds: string[] = [];

afterEach(async () => {
  await db.deliveryWindowCapacity.deleteMany({
    where: { windowId: { in: createdWindowIds } },
  });
  await db.deliveryWindow.deleteMany({
    where: { id: { in: createdWindowIds.splice(0) } },
  });
  await db.deliveryZone.deleteMany({
    where: { id: { in: createdZoneIds.splice(0) } },
  });
});

describe("FR-011, R15 capacity concurrency", () => {
  it("FR-011 only one of two competing checkouts takes the last slot", async () => {
    const zone = await db.deliveryZone.create({
      data: {
        name: `Capacity test ${randomUUID()}`,
        feeKobo: 150_000,
        isActive: true,
      },
      select: { id: true },
    });
    createdZoneIds.push(zone.id);

    const window = await db.deliveryWindow.create({
      data: {
        zoneId: zone.id,
        label: "08:00-10:00",
        startTime: new Date("1970-01-01T08:00:00.000Z"),
        endTime: new Date("1970-01-01T10:00:00.000Z"),
        isActive: true,
      },
      select: { id: true },
    });
    createdWindowIds.push(window.id);

    const date = new Date("2026-12-17T00:00:00.000Z");
    await db.deliveryWindowCapacity.create({
      data: { windowId: window.id, date, capacity: 1, reserved: 0 },
    });

    const results = await Promise.all([
      db.$transaction((tx) =>
        reserveWindowCapacity(tx, { windowId: window.id, date }),
      ),
      db.$transaction((tx) =>
        reserveWindowCapacity(tx, { windowId: window.id, date }),
      ),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);

    const row = await db.deliveryWindowCapacity.findUnique({
      where: { windowId_date: { windowId: window.id, date } },
      select: { reserved: true },
    });
    expect(row?.reserved).toBe(1);
  });
});
