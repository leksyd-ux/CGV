"use server";

import { z } from "zod";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";
import type { Result } from "@/lib/result";
import { deleteAccount, type DeleteAccountResult } from "@/features/privacy/service";

const actionSchema = z.object({
  confirmation: z.literal("DELETE"),
});

export async function requestAccountDeletionAction(
  raw: unknown,
): Promise<Result<DeleteAccountResult>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const parsed = actionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Type DELETE to confirm account deletion." };
  }

  try {
    return await deleteAccount({
      userId: user.id,
      supabaseUid: user.supabaseUid,
    });
  } catch (error) {
    logger.error("privacy.delete_account.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not delete the account." };
  }
}
