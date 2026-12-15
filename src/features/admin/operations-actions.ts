"use server";

import { revalidatePath } from "next/cache";
import { incidentInputSchema } from "@/features/admin/delivery-schemas";
import { recordFoodIncident } from "@/features/admin/operations-service";
import type { Result } from "@/lib/result";
import { canManageAdmin } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";

export async function createIncidentAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  if (!canManageAdmin(user.role)) {
    return { ok: false, error: "You do not have permission to do that." };
  }

  const parsed = incidentInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the incident details.",
    };
  }

  const occurredAt = new Date(`${parsed.data.occurredAt}T12:00:00.000Z`);
  if (Number.isNaN(occurredAt.getTime())) {
    return { ok: false, error: "Choose a valid date." };
  }

  try {
    const result = await recordFoodIncident(
      {
        occurredAt,
        description: parsed.data.description,
        actionTaken: parsed.data.actionTaken,
      },
      user.id,
    );
    revalidatePath("/admin");
    revalidatePath("/admin/incidents");
    return { ok: true, data: result };
  } catch (error) {
    logger.error("admin.incident.create_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not record this incident. Please try again.",
    };
  }
}
