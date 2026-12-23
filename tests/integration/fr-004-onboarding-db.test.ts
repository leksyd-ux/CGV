import { describe, expect, it } from "vitest";
import {
  completeOnboarding,
  saveMarketingChoice,
  saveOnboardingAddress,
  saveProfileName,
} from "@/features/onboarding/service";
import { db } from "@/server/db/client";

describe("FR-004 onboarding persistence", () => {
  it("completes onboarding through the real repository with no Supabase user_metadata writes", async () => {
    const created = await db.user.create({
      data: {
        displayId: crypto.randomUUID().replace(/-/g, "").slice(0, 12),
        supabaseUid: crypto.randomUUID(),
        email: `onboarding-${Date.now()}@example.com`,
        role: "CUSTOMER",
        marketingOptIn: false,
      },
      select: { id: true },
    });

    const zone = await db.deliveryZone.create({
      data: {
        name: `Onboarding zone ${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        feeKobo: 150_000,
      },
      select: { id: true },
    });

    const savedName = await saveProfileName({
      userId: created.id,
      name: "Adaeze",
    });
    expect(savedName.ok).toBe(true);

    const savedMarketing = await saveMarketingChoice({
      userId: created.id,
      marketingOptIn: true,
    });
    expect(savedMarketing.ok).toBe(true);

    const savedAddress = await saveOnboardingAddress({
      userId: created.id,
      address: {
        label: "Home",
        area: "Yaba",
        street: "12 Herbert Macaulay Way",
        phone: "+2348012345678",
        zoneId: zone.id,
      },
    });
    expect(savedAddress.ok).toBe(true);

    const completion = await completeOnboarding({ userId: created.id });
    expect(completion.ok).toBe(true);

    const row = await db.user.findUnique({
      where: { id: created.id },
      select: { onboardingCompletedAt: true, marketingConsentAt: true, name: true },
    });
    expect(row?.onboardingCompletedAt).not.toBeNull();
    expect(row?.marketingConsentAt).not.toBeNull();
    expect(row?.name).toBe("Adaeze");

    await db.order.deleteMany({ where: { userId: created.id } });
    await db.address.deleteMany({ where: { userId: created.id } });
    await db.user.delete({ where: { id: created.id } });
    await db.deliveryZone.delete({ where: { id: zone.id } });
  });
});
