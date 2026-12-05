"use server";

import { cookies } from "next/headers";
import {
  acknowledgePrivacySchema,
  marketingChoiceSchema,
  onboardingAddressSchema,
  profileNameSchema,
} from "@/features/onboarding/schemas";
import {
  saveMarketingChoice,
  saveOnboardingAddress,
  saveProfileName,
} from "@/features/onboarding/service";
import type { Result } from "@/lib/result";
import { getCurrentUserSession } from "@/server/auth/session";

const PRIVACY_ACK_COOKIE = "cgv_privacy_ack";

async function hasPrivacyAcknowledgement(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(PRIVACY_ACK_COOKIE)?.value === "1";
}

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

  const cookieStore = await cookies();
  cookieStore.set(PRIVACY_ACK_COOKIE, "1", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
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

  const privacyAcknowledged = await hasPrivacyAcknowledgement();
  const res = await saveMarketingChoice({
    userId: user.id,
    privacyAcknowledged,
    marketingOptIn: parsed.data.marketingOptIn,
  });

  if (!res.ok) return res;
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

  const privacyAcknowledged = await hasPrivacyAcknowledgement();
  const res = await saveProfileName({
    userId: user.id,
    privacyAcknowledged,
    name: parsed.data.name,
  });

  if (!res.ok) return res;
  return { ok: true, data: { name: res.data.name } };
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

  const privacyAcknowledged = await hasPrivacyAcknowledgement();
  return saveOnboardingAddress({
    userId: user.id,
    privacyAcknowledged,
    address: parsed.data,
  });
}
