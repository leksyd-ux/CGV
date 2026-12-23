import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { eraseUserData } from "@/server/db/privacy-repository";
import { db } from "@/server/db/client";

const createdUserIds: string[] = [];
const createdZoneIds: string[] = [];
const createdOrderIds: string[] = [];
const createdAuditIds: string[] = [];
const createdRateLimitKeys: string[] = [];

afterEach(async () => {
  await db.order.deleteMany({ where: { id: { in: createdOrderIds.splice(0) } } });
  await db.auditLog.deleteMany({
    where: { id: { in: createdAuditIds.splice(0) } },
  });
  await db.user.deleteMany({ where: { id: { in: createdUserIds.splice(0) } } });
  await db.deliveryZone.deleteMany({
    where: { id: { in: createdZoneIds.splice(0) } },
  });
  await db.rateLimit.deleteMany({
    where: { key: { in: createdRateLimitKeys.splice(0) } },
  });
});

describe("FR-049, R40 deleted account cleanup", () => {
  it("FR-049 removes user properties and keeps order-linked records", async () => {
    const zone = await db.deliveryZone.create({
      data: { name: `Privacy zone ${randomUUID()}`, feeKobo: 100_000 },
      select: { id: true },
    });
    createdZoneIds.push(zone.id);

    const user = await db.user.create({
      data: {
        displayId: randomUUID().replace(/-/g, "").slice(0, 12),
        supabaseUid: randomUUID(),
        email: `privacy-${randomUUID()}@example.com`,
        phone: `+23480${Math.floor(10000000 + Math.random() * 90000000)}`,
        name: "Privacy Test",
        marketingOptIn: true,
      },
      select: { id: true, phone: true, email: true },
    });
    createdUserIds.push(user.id);

    const retainedAddress = await db.address.create({
      data: {
        userId: user.id,
        label: "Home",
        area: "Lagos Island",
        street: "1 Test Street",
        phone: user.phone ?? "+2348012345678",
        zoneId: zone.id,
      },
      select: { id: true },
    });
    await db.address.create({
      data: {
        userId: user.id,
        label: "Work",
        area: "Lagos Mainland",
        street: "2 Test Street",
        phone: user.phone ?? "+2348012345678",
        zoneId: zone.id,
      },
    });
    const order = await db.order.create({
      data: {
        orderNumber: `PRV-${randomUUID().replace(/-/g, "").slice(0, 8)}`,
        userId: user.id,
        addressId: retainedAddress.id,
        subtotalKobo: 450_000,
        deliveryFeeKobo: 100_000,
        totalKobo: 550_000,
      },
      select: { id: true },
    });
    createdOrderIds.push(order.id);
    await db.cart.create({ data: { userId: user.id, expiresAt: new Date() } });
    await db.notification.create({
      data: {
        userId: user.id,
        channel: "EMAIL",
        template: "TEST",
        payload: {},
        idempotencyKey: randomUUID(),
      },
    });
    await db.rateLimit.create({
      data: {
        key: `otp_send:${user.phone}`,
        count: 1,
        windowStart: new Date(),
      },
    });
    createdRateLimitKeys.push(`otp_send:${user.phone}`);
    if (user.email) {
      await db.rateLimit.create({
        data: {
          key: `fail_login:${user.email}`,
          count: 1,
          windowStart: new Date(),
        },
      });
      createdRateLimitKeys.push(`fail_login:${user.email}`);
    }

    const result = await eraseUserData(user.id);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const erasedUser = await db.user.findUnique({
      where: { id: user.id },
      select: {
        email: true,
        phone: true,
        name: true,
        deletedAt: true,
        supabaseUid: true,
      },
    });
    expect(erasedUser?.email).toBeNull();
    expect(erasedUser?.phone).toBeNull();
    expect(erasedUser?.name).toBeNull();
    expect(erasedUser?.deletedAt).not.toBeNull();
    expect(erasedUser?.supabaseUid).not.toBe(user.id);

    expect(await db.address.count({ where: { userId: user.id } })).toBe(1);
    const keptAddress = await db.address.findUnique({
      where: { id: retainedAddress.id },
      select: { area: true, street: true, phone: true },
    });
    expect(keptAddress).toEqual({
      area: "Deleted",
      street: "Deleted",
      phone: "REMOVED",
    });
    expect(await db.cart.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.notification.count({ where: { userId: user.id } })).toBe(0);
    expect(await db.order.findUnique({ where: { id: order.id } })).not.toBeNull();

    const audit = await db.auditLog.findFirst({
      where: { action: "ACCOUNT_DELETED", targetId: user.id },
      select: { id: true },
    });
    if (audit) createdAuditIds.push(audit.id);
    expect(audit).not.toBeNull();
    expect(result.data.addressesDeleted).toBe(1);
    expect(result.data.addressesAnonymized).toBe(1);
  });
});
