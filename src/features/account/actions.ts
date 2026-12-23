"use server";

import { z } from "zod";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import { getCurrentUserSession } from "@/server/auth/session";
import { nigerianPhoneSchema } from "@/features/auth/schemas";
import {
  updateUserMarketingOptIn,
  updateUserName,
  updateUserPhone,
} from "@/server/db/user-repository";
import { logger } from "@/server/logger";

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(100, "Name must be 100 characters or fewer."),
});

const marketingSchema = z.object({
  marketingOptIn: z.boolean(),
});

const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : null))
    .refine(
      (value) => value === null || nigerianPhoneSchema.safeParse(value).success,
      "Enter a valid Nigerian phone number (for example 08012345678 or +2348012345678).",
    ),
});

export async function updateAccountNameAction(
  raw: unknown,
): Promise<Result<{ name: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = nameSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Enter your name.",
    };
  }

  try {
    const updated = await updateUserName(user.id, parsed.data.name);
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "ACCOUNT_NAME_UPDATED",
      targetType: "User",
      targetId: user.id,
      after: { hasName: Boolean(updated.name) },
    });
    return { ok: true, data: { name: updated.name ?? parsed.data.name } };
  } catch (error) {
    logger.error("account.name_update.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not save your name. Please try again." };
  }
}

export async function updateAccountMarketingAction(
  raw: unknown,
): Promise<Result<{ marketingOptIn: boolean }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = marketingSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid marketing preference." };
  }

  try {
    const updated = await updateUserMarketingOptIn(
      user.id,
      parsed.data.marketingOptIn,
    );
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "ACCOUNT_MARKETING_UPDATED",
      targetType: "User",
      targetId: user.id,
      after: { marketingOptIn: updated.marketingOptIn },
    });
    return {
      ok: true,
      data: { marketingOptIn: updated.marketingOptIn },
    };
  } catch (error) {
    logger.error("account.marketing_update.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not save your preference. Please try again.",
    };
  }
}

export async function updateAccountPhoneAction(
  raw: unknown,
): Promise<Result<{ phone: string | null }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = phoneSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Enter a valid Nigerian phone number.",
    };
  }

  try {
    const updated = await updateUserPhone(user.id, parsed.data.phone);
    await writeAuditBestEffort({
      actorType: "USER",
      actorId: user.id,
      action: "ACCOUNT_PHONE_UPDATED",
      targetType: "User",
      targetId: user.id,
      after: { hasPhone: Boolean(updated.phone) },
    });
    return { ok: true, data: { phone: updated.phone } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Unique constraint")) {
      return {
        ok: false,
        error: "That phone number is already used by another account.",
      };
    }
    logger.error("account.phone_update.failed", {
      reason: message || "unknown",
    });
    return { ok: false, error: "Could not save your phone number." };
  }
}
