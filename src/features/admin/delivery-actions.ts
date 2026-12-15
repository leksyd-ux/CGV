"use server";

import { revalidatePath } from "next/cache";
import {
  saveAdminArea,
  saveAdminZone,
  saveCapacities,
  saveZoneWindows,
} from "@/features/admin/delivery-service";
import {
  saveAreaPayloadSchema,
  saveZonePayloadSchema,
  seedWindowsPayloadSchema,
  setCapacitiesPayloadSchema,
} from "@/features/admin/delivery-schemas";
import type { Result } from "@/lib/result";
import { canManageOperations } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";

async function getOperationsUser() {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false as const, error: "Please sign in to continue." };
  }
  if (!canManageOperations(user.role)) {
    return { ok: false as const, error: "You do not have operations access." };
  }
  return { ok: true as const, user };
}

function parseDateKey(value: string): Date | null {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function revalidateDelivery(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/delivery");
  revalidatePath("/admin/delivery/capacity");
  revalidatePath("/addresses");
  revalidatePath("/onboarding");
  revalidatePath("/checkout");
}

export async function saveZoneAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const staff = await getOperationsUser();
  if (!staff.ok) return staff;

  const parsed = saveZonePayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the zone details.",
    };
  }

  try {
    const result = await saveAdminZone(
      parsed.data.input,
      staff.user.id,
      parsed.data.id,
    );
    revalidateDelivery();
    return { ok: true, data: result };
  } catch (error) {
    logger.error("admin.delivery.zone_save_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not save this zone. Please try again." };
  }
}

export async function seedWindowsAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const staff = await getOperationsUser();
  if (!staff.ok) return staff;

  const parsed = seedWindowsPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid zone." };
  }

  try {
    const result = await saveZoneWindows(parsed.data.zoneId, staff.user.id);
    revalidateDelivery();
    return { ok: true, data: result };
  } catch (error) {
    logger.error("admin.delivery.seed_windows_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not add the standard slots. Please try again.",
    };
  }
}

export async function setCapacitiesAction(
  raw: unknown,
): Promise<Result<{ saved: true }>> {
  const staff = await getOperationsUser();
  if (!staff.ok) return staff;

  const parsed = setCapacitiesPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the capacity values.",
    };
  }

  const date = parseDateKey(parsed.data.date);
  if (!date) {
    return { ok: false, error: "Choose a valid date." };
  }

  try {
    await saveCapacities({
      zoneId: parsed.data.zoneId,
      date,
      entries: parsed.data.entries,
      actorId: staff.user.id,
    });
    revalidateDelivery();
    return { ok: true, data: { saved: true } };
  } catch (error) {
    logger.error("admin.delivery.capacity_save_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not save capacity. Please try again.",
    };
  }
}

export async function saveAreaAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const staff = await getOperationsUser();
  if (!staff.ok) return staff;

  const parsed = saveAreaPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Check the area details.",
    };
  }

  try {
    const result = await saveAdminArea(
      parsed.data.input,
      staff.user.id,
      parsed.data.id,
    );
    revalidateDelivery();
    return { ok: true, data: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("Unique constraint")) {
      return { ok: false, error: "This area already exists in the zone." };
    }
    logger.error("admin.delivery.area_save_failed", {
      reason: message || "unknown",
    });
    return { ok: false, error: "Could not save this area. Please try again." };
  }
}
