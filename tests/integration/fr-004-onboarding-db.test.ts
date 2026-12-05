import { randomUUID } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  EMPTY_ZONES_MESSAGE,
  saveMarketingChoice,
  saveOnboardingAddress,
  saveProfileName,
} from "@/features/onboarding/service";
import { db } from "@/server/db/client";
import {
  listActiveDeliveryZones,
  upsertEmailUser,
} from "@/server/db/user-repository";

const createdUserIds: string[] = [];

describe("FR-001, FR-004, R39 onboarding persistence", () => {
  afterEach(async () => {
    if (createdUserIds.length > 0) {
      await db.user.deleteMany({
        where: { id: { in: createdUserIds.splice(0, createdUserIds.length) } },
      });
    }
  });

  it("FR-001 creates email user with deferred null phone and default marketingOptIn=false", async () => {
    const user = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `test-${randomUUID()}@example.com`,
    });
    createdUserIds.push(user.id);

    expect(user.phone).toBeNull();
    expect(user.phoneVerifiedAt).toBeNull();
    expect(user.marketingOptIn).toBe(false);

    const optIn = await saveMarketingChoice({
      userId: user.id,
      privacyAcknowledged: true,
      marketingOptIn: true,
    });
    expect(optIn.ok).toBe(true);
    if (optIn.ok) {
      expect(optIn.data.marketingOptIn).toBe(true);
    }

    const named = await saveProfileName({
      userId: user.id,
      privacyAcknowledged: true,
      name: "Adaeze Okafor",
    });
    expect(named.ok).toBe(true);
    if (named.ok) {
      expect(named.data.name).toBe("Adaeze Okafor");
    }
  });

  it("FR-004 returns empty delivery zones on an empty database and rejects missing zone", async () => {
    const zones = await listActiveDeliveryZones();
    expect(zones).toEqual([]);

    const user = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `zone-test-${randomUUID()}@example.com`,
    });
    createdUserIds.push(user.id);

    const res = await saveOnboardingAddress({
      userId: user.id,
      privacyAcknowledged: true,
      address: {
        label: "Home",
        area: "Yaba",
        street: "12 Herbert Macaulay Way",
        phone: "+2348012345678",
        zoneId: randomUUID(),
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toBe(EMPTY_ZONES_MESSAGE);
    }
  });
});
