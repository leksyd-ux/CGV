import type { Prisma } from "@prisma/client";
import type {
  AdminArea,
  AdminCapacityRow,
  AdminWindow,
  AdminZone,
} from "@/features/admin/delivery-types";
import type {
  AreaInput,
  CapacityEntry,
  ZoneInput,
} from "@/features/admin/delivery-schemas";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";

const STANDARD_WINDOWS = [
  ["08:00-10:00", "08:00", "10:00"],
  ["10:00-12:00", "10:00", "12:00"],
  ["12:00-14:00", "12:00", "14:00"],
  ["14:00-16:00", "14:00", "16:00"],
  ["16:00-18:00", "16:00", "18:00"],
] as const;

function formatTime(value: Date): string {
  return value.toISOString().slice(11, 16);
}

async function seedStandardWindows(
  tx: Prisma.TransactionClient,
  zoneId: string,
): Promise<void> {
  for (const [label, start, end] of STANDARD_WINDOWS) {
    const startTime = new Date(`1970-01-01T${start}:00.000Z`);
    const endTime = new Date(`1970-01-01T${end}:00.000Z`);
    const existing = await tx.deliveryWindow.findFirst({
      where: { zoneId, label },
      select: { id: true },
    });
    if (existing) {
      await tx.deliveryWindow.update({
        where: { id: existing.id },
        data: { startTime, endTime, isActive: true },
      });
    } else {
      await tx.deliveryWindow.create({
        data: { zoneId, label, startTime, endTime, isActive: true },
      });
    }
  }
}

export async function listAdminZones(): Promise<AdminZone[]> {
  const zones = await db.deliveryZone.findMany({
    select: {
      id: true,
      name: true,
      feeKobo: true,
      isActive: true,
      _count: { select: { windows: true, addresses: true, areas: true } },
    },
    orderBy: { name: "asc" },
  });

  return zones.map((zone) => ({
    id: zone.id,
    name: zone.name,
    feeKobo: zone.feeKobo,
    isActive: zone.isActive,
    windowCount: zone._count.windows,
    areaCount: zone._count.areas,
    addressCount: zone._count.addresses,
  }));
}

export async function findAdminZone(id: string): Promise<AdminZone | null> {
  const zone = await db.deliveryZone.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      feeKobo: true,
      isActive: true,
      _count: { select: { windows: true, addresses: true, areas: true } },
    },
  });
  if (!zone) return null;
  return {
    id: zone.id,
    name: zone.name,
    feeKobo: zone.feeKobo,
    isActive: zone.isActive,
    windowCount: zone._count.windows,
    areaCount: zone._count.areas,
    addressCount: zone._count.addresses,
  };
}

export async function listAdminAreas(zoneId: string): Promise<AdminArea[]> {
  const areas = await db.deliveryArea.findMany({
    where: { zoneId },
    select: {
      id: true,
      zoneId: true,
      name: true,
      isActive: true,
      _count: { select: { addresses: true } },
    },
    orderBy: { name: "asc" },
  });
  return areas.map((area) => ({
    id: area.id,
    zoneId: area.zoneId,
    name: area.name,
    isActive: area.isActive,
    addressCount: area._count.addresses,
  }));
}

export async function createAdminArea(
  zoneId: string,
  input: AreaInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const zone = await tx.deliveryZone.findUnique({
      where: { id: zoneId },
      select: { id: true, name: true },
    });
    if (!zone) throw new Error("Zone not found.");

    const area = await tx.deliveryArea.create({
      data: { zoneId, name: input.name, isActive: input.isActive },
      select: { id: true },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "DELIVERY_AREA_CREATED",
        targetType: "DeliveryArea",
        targetId: area.id,
        after: { zoneId, name: input.name, isActive: input.isActive },
      },
      tx,
    );
    return area;
  });
}

export async function updateAdminArea(
  areaId: string,
  input: AreaInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const before = await tx.deliveryArea.findUnique({
      where: { id: areaId },
      select: { zoneId: true, name: true, isActive: true },
    });
    if (!before) throw new Error("Area not found.");

    await tx.deliveryArea.update({
      where: { id: areaId },
      data: { name: input.name, isActive: input.isActive },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "DELIVERY_AREA_UPDATED",
        targetType: "DeliveryArea",
        targetId: areaId,
        before,
        after: {
          zoneId: input.zoneId,
          name: input.name,
          isActive: input.isActive,
        },
      },
      tx,
    );
    return { id: areaId };
  });
}

export async function createAdminZone(
  input: ZoneInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const zone = await tx.deliveryZone.create({
      data: {
        name: input.name,
        feeKobo: input.feeKobo,
        isActive: input.isActive,
      },
      select: { id: true },
    });

    // The owner-approved standard slots are created with the zone (FR-039).
    await seedStandardWindows(tx, zone.id);

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "DELIVERY_ZONE_CREATED",
        targetType: "DeliveryZone",
        targetId: zone.id,
        after: {
          name: input.name,
          feeKobo: input.feeKobo,
          isActive: input.isActive,
          windows: STANDARD_WINDOWS.map(([label]) => label),
        },
      },
      tx,
    );

    return { id: zone.id };
  });
}

export async function updateAdminZone(
  zoneId: string,
  input: ZoneInput,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const before = await tx.deliveryZone.findUnique({
      where: { id: zoneId },
      select: { name: true, feeKobo: true, isActive: true },
    });
    if (!before) {
      throw new Error("Zone not found.");
    }

    await tx.deliveryZone.update({
      where: { id: zoneId },
      data: {
        name: input.name,
        feeKobo: input.feeKobo,
        isActive: input.isActive,
      },
    });

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "DELIVERY_ZONE_UPDATED",
        targetType: "DeliveryZone",
        targetId: zoneId,
        before,
        after: {
          name: input.name,
          feeKobo: input.feeKobo,
          isActive: input.isActive,
        },
      },
      tx,
    );

    return { id: zoneId };
  });
}

export async function seedZoneWindows(
  zoneId: string,
  actorId: string,
): Promise<{ id: string }> {
  return db.$transaction(async (tx) => {
    const zone = await tx.deliveryZone.findUnique({
      where: { id: zoneId },
      select: { id: true },
    });
    if (!zone) {
      throw new Error("Zone not found.");
    }

    await seedStandardWindows(tx, zoneId);

    await writeAudit(
      {
        actorType: "USER",
        actorId,
        action: "DELIVERY_ZONE_UPDATED",
        targetType: "DeliveryZone",
        targetId: zoneId,
        after: { windowsSeeded: true },
      },
      tx,
    );

    return { id: zoneId };
  });
}

export async function listAdminWindows(zoneId: string): Promise<AdminWindow[]> {
  const windows = await db.deliveryWindow.findMany({
    where: { zoneId },
    select: {
      id: true,
      label: true,
      startTime: true,
      endTime: true,
      isActive: true,
    },
    orderBy: { startTime: "asc" },
  });

  return windows.map((window) => ({
    id: window.id,
    label: window.label,
    startTime: formatTime(window.startTime),
    endTime: formatTime(window.endTime),
    isActive: window.isActive,
  }));
}

export async function listZoneCapacity(
  zoneId: string,
  date: Date,
): Promise<AdminCapacityRow[]> {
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
      windowId: window.id,
      label: window.label,
      startTime: formatTime(window.startTime),
      endTime: formatTime(window.endTime),
      capacity: capacity?.capacity ?? 0,
      reserved: capacity?.reserved ?? 0,
    };
  });
}

export async function setWindowCapacities(input: {
  zoneId: string;
  date: Date;
  entries: CapacityEntry[];
  actorId: string;
}): Promise<void> {
  await db.$transaction(async (tx) => {
    const windowIds = input.entries.map((entry) => entry.windowId);
    const windows = await tx.deliveryWindow.findMany({
      where: { id: { in: windowIds }, zoneId: input.zoneId },
      select: { id: true },
    });
    const owned = new Set(windows.map((window) => window.id));
    if (input.entries.some((entry) => !owned.has(entry.windowId))) {
      throw new Error("Invalid delivery window.");
    }

    for (const entry of input.entries) {
      await tx.deliveryWindowCapacity.upsert({
        where: {
          windowId_date: { windowId: entry.windowId, date: input.date },
        },
        update: { capacity: entry.capacity },
        create: {
          windowId: entry.windowId,
          date: input.date,
          capacity: entry.capacity,
        },
      });
    }

    await writeAudit(
      {
        actorType: "USER",
        actorId: input.actorId,
        action: "DELIVERY_CAPACITY_SET",
        targetType: "DeliveryZone",
        targetId: input.zoneId,
        after: {
          date: input.date.toISOString().slice(0, 10),
          entries: input.entries,
        },
      },
      tx,
    );
  });
}
