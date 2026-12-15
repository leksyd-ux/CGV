"use server";

import {
  acknowledgePrivacySchema,
  marketingChoiceSchema,
  onboardingAddressSchema,
  profileNameSchema,
} from "@/features/onboarding/schemas";
import {
  acknowledgePrivacy,
  completeOnboarding,
  saveMarketingChoice,
  saveOnboardingAddress,
  saveProfileName,
} from "@/features/onboarding/service";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import { getCurrentUserSession } from "@/server/auth/session";

export async function acknowledgePrivacyAction(
  raw: unknown,
): Promise<Result<{ acknowledged: true }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = acknowledgePrivacySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please acknowledge the privacy notice.",
    };
  }

  const res = await acknowledgePrivacy({ userId: user.id });
  if (!res.ok) return res;

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: user.id,
    action: "ONBOARDING_PRIVACY_ACK",
    targetType: "User",
    targetId: user.id,
  });

  return { ok: true, data: { acknowledged: true } };
}

export async function saveMarketingChoiceAction(
  raw: unknown,
): Promise<Result<{ marketingOptIn: boolean }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = marketingChoiceSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid marketing preference." };
  }

  const privacyAcknowledged = Boolean(user.privacyAcknowledgedAt);
  const res = await saveMarketingChoice({
    userId: user.id,
    privacyAcknowledged,
    marketingOptIn: parsed.data.marketingOptIn,
  });

  if (!res.ok) return res;

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: user.id,
    action: "ONBOARDING_MARKETING_SET",
    targetType: "User",
    targetId: user.id,
    after: { marketingOptIn: res.data.marketingOptIn },
  });

  return { ok: true, data: { marketingOptIn: res.data.marketingOptIn } };
}

export async function saveProfileNameAction(
  raw: unknown,
): Promise<Result<{ name: string | null }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = profileNameSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter a valid name.",
    };
  }

  const privacyAcknowledged = Boolean(user.privacyAcknowledgedAt);
  const res = await saveProfileName({
    userId: user.id,
    privacyAcknowledged,
    name: parsed.data.name,
  });

  if (!res.ok) return res;

  await writeAuditBestEffort({
    actorType: "USER",
    actorId: user.id,
    action: "ONBOARDING_NAME_SET",
    targetType: "User",
    targetId: user.id,
    after: { hasName: Boolean(res.data.name) },
  });

  return { ok: true, data: { name: res.data.name } };
}

async function markOnboardingCompleted(userId: string): Promise<void> {
  await completeOnboarding({ userId });
}

export async function completeOnboardingAction(): Promise<
  Result<{ completed: true }>
> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const privacyAcknowledged = Boolean(user.privacyAcknowledgedAt);
  if (!privacyAcknowledged) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before continuing.",
    };
  }

  await markOnboardingCompleted(user.id);
  await writeAuditBestEffort({
    actorType: "USER",
    actorId: user.id,
    action: "ONBOARDING_COMPLETED",
    targetType: "User",
    targetId: user.id,
  });
  return { ok: true, data: { completed: true } };
}

export async function saveOnboardingAddressAction(
  raw: unknown,
): Promise<Result<{ addressId: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = onboardingAddressSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your address details.",
    };
  }

  const privacyAcknowledged = Boolean(user.privacyAcknowledgedAt);
  const res = await saveOnboardingAddress({
    userId: user.id,
    privacyAcknowledged,
    address: parsed.data,
  });
  if (res.ok) {
    await markOnboardingCompleted(user.id);
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "ADDRESS_CREATED",
      targetType: "User",
      targetId: user.id,
      after: { addressId: res.data.addressId },
    });
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "ONBOARDING_COMPLETED",
      targetType: "User",
      targetId: user.id,
    });
  }
  return res;
}
