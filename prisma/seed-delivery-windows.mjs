import { PrismaClient } from "@prisma/client";

// Owner-approved standard 2-hour slots. Capacity is NOT seeded: the admin sets
// it per window and date in DeliveryWindowCapacity (FR-039).
const SLOTS = [
  ["08:00-10:00", "08:00", "10:00"],
  ["10:00-12:00", "10:00", "12:00"],
  ["12:00-14:00", "12:00", "14:00"],
  ["14:00-16:00", "14:00", "16:00"],
  ["16:00-18:00", "16:00", "18:00"],
];

const db = new PrismaClient();
const zones = await db.deliveryZone.findMany({
  where: { isActive: true },
  select: { id: true },
});

let created = 0;
let updated = 0;

for (const zone of zones) {
  for (const [label, start, end] of SLOTS) {
    const startTime = new Date(`1970-01-01T${start}:00.000Z`);
    const endTime = new Date(`1970-01-01T${end}:00.000Z`);
    const existing = await db.deliveryWindow.findFirst({
      where: { zoneId: zone.id, label },
      select: { id: true },
    });

    if (existing) {
      await db.deliveryWindow.update({
        where: { id: existing.id },
        data: { startTime, endTime, isActive: true },
      });
      updated += 1;
    } else {
      await db.deliveryWindow.create({
        data: { zoneId: zone.id, label, startTime, endTime, isActive: true },
      });
      created += 1;
    }
  }
}

process.stdout.write(
  `delivery windows: ${created} created, ${updated} updated across ${zones.length} zones\n`,
);

await db.$disconnect();
