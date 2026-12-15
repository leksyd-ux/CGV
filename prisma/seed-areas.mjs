import { PrismaClient } from "@prisma/client";

// PLACEHOLDER(Q13): launch zone names and fees are interim seed values for the
// owner to replace in Admin -> Delivery. Customers select from the 20 Lagos
// Local Government Areas below (assigned to a zone for delivery fees/slots).
const ZONES = [
  {
    name: "Lagos Mainland",
    feeKobo: 200_000,
    areas: [
      "Agege",
      "Ajeromi-Ifelodun",
      "Alimosho",
      "Amuwo-Odofin",
      "Apapa",
      "Badagry",
      "Ifako-Ijaiye",
      "Ikeja",
      "Ikorodu",
      "Kosofe",
      "Lagos Mainland",
      "Mushin",
      "Ojo",
      "Oshodi-Isolo",
      "Shomolu",
      "Surulere",
    ],
  },
  {
    name: "Lagos Island",
    feeKobo: 300_000,
    areas: ["Epe", "Eti-Osa", "Ibeju-Lekki", "Lagos Island"],
  },
];

const db = new PrismaClient();
let zonesCreated = 0;
let areasCreated = 0;
let areasRemoved = 0;
let areasDeactivated = 0;

for (const zoneSeed of ZONES) {
  let zone = await db.deliveryZone.findFirst({
    where: { name: zoneSeed.name },
    select: { id: true },
  });
  if (!zone) {
    zone = await db.deliveryZone.create({
      data: {
        name: zoneSeed.name,
        feeKobo: zoneSeed.feeKobo,
        isActive: true,
      },
      select: { id: true },
    });
    zonesCreated += 1;
  }

  for (const name of zoneSeed.areas) {
    const existing = await db.deliveryArea.findUnique({
      where: { zoneId_name: { zoneId: zone.id, name } },
      select: { id: true, isActive: true },
    });
    if (existing) {
      if (!existing.isActive) {
        await db.deliveryArea.update({
          where: { id: existing.id },
          data: { isActive: true },
        });
      }
      continue;
    }
    await db.deliveryArea.create({
      data: { zoneId: zone.id, name, isActive: true },
    });
    areasCreated += 1;
  }

  const stale = await db.deliveryArea.findMany({
    where: { zoneId: zone.id, name: { notIn: zoneSeed.areas } },
    select: { id: true, _count: { select: { addresses: true } } },
  });
  for (const area of stale) {
    if (area._count.addresses === 0) {
      await db.deliveryArea.delete({ where: { id: area.id } });
      areasRemoved += 1;
    } else {
      await db.deliveryArea.update({
        where: { id: area.id },
        data: { isActive: false },
      });
      areasDeactivated += 1;
    }
  }
}

process.stdout.write(
  `LGA seed: ${zonesCreated} zones created, ${areasCreated} LGAs created, ${areasRemoved} old areas removed, ${areasDeactivated} old areas deactivated\n`,
);
await db.$disconnect();
