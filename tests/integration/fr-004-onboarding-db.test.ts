import { randomUUID } from "crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  acknowledgePrivacy,
  completeOnboarding,
  EMPTY_ZONES_MESSAGE,
  saveMarketingChoice,
  saveOnboardingAddress,
  saveProfileName,
} from "@/features/onboarding/service";
import { db } from "@/server/db/client";
import { upsertEmailUser } from "@/server/db/user-repository";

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
    const created = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `test-${randomUUID()}@example.com`,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const user = created.data;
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

  it("FR-004 rejects a delivery zone that is not active", async () => {
    const user = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `zone-test-${randomUUID()}@example.com`,
    });
    expect(user.ok).toBe(true);
    if (!user.ok) return;
    createdUserIds.push(user.data.id);

    const res = await saveOnboardingAddress({
      userId: user.data.id,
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

  it("SEC-03 R30 does not rebind an existing email to a different supabaseUid", async () => {
    const email = `conflict-${randomUUID()}@example.com`;
    const originalUid = randomUUID();

    const first = await upsertEmailUser({ supabaseUid: originalUid, email });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    createdUserIds.push(first.data.id);

    const second = await upsertEmailUser({ supabaseUid: randomUUID(), email });
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.reason).toBe("identity_conflict");
    }

    const row = await db.user.findUnique({
      where: { email },
      select: { supabaseUid: true },
    });
    expect(row?.supabaseUid).toBe(originalUid);
  });

  it("FR-049 R39 persists privacy acknowledgement and marketing consent timestamps", async () => {
    const created = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `consent-${randomUUID()}@example.com`,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    createdUserIds.push(created.data.id);

    const ack = await acknowledgePrivacy({ userId: created.data.id });
    expect(ack.ok).toBe(true);

    const optedIn = await saveMarketingChoice({
      userId: created.data.id,
      privacyAcknowledged: true,
      marketingOptIn: true,
    });
    expect(optedIn.ok).toBe(true);

    const row = await db.user.findUnique({
      where: { id: created.data.id },
      select: { privacyAcknowledgedAt: true, marketingConsentAt: true },
    });
    expect(row?.privacyAcknowledgedAt).not.toBeNull();
    expect(row?.marketingConsentAt).not.toBeNull();
  });

  it("FR-004 persists onboarding completion in the database", async () => {
    const created = await upsertEmailUser({
      supabaseUid: randomUUID(),
      email: `complete-${randomUUID()}@example.com`,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    createdUserIds.push(created.data.id);

    const result = await completeOnboarding({ userId: created.data.id });
    expect(result.ok).toBe(true);

    const row = await db.user.findUnique({
      where: { id: created.data.id },
      select: { onboardingCompletedAt: true },
    });
    expect(row?.onboardingCompletedAt).not.toBeNull();
  });
});
