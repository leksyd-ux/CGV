"use server";

import { revalidatePath } from "next/cache";
import {
  saveDishPayloadSchema,
  saveProductPayloadSchema,
} from "@/features/admin/schemas";
import { saveAdminDish, saveAdminProduct } from "@/features/admin/service";
import type { Result } from "@/lib/result";
import { canManageCatalog } from "@/server/auth/roles";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";

async function getStaffUser() {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false as const, error: "Please sign in to continue." };
  }
  if (!canManageCatalog(user.role)) {
    return { ok: false as const, error: "You do not have catalog access." };
  }
  return { ok: true as const, user };
}

function revalidateCatalog(): void {
  revalidatePath("/admin");
  revalidatePath("/admin/catalog");
  revalidatePath("/dashboard");
  revalidatePath("/kitchen");
  revalidatePath("/pantry");
}

export async function saveDishAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const staff = await getStaffUser();
  if (!staff.ok) return staff;

  const parsed = saveDishPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the dish details.",
    };
  }

  try {
    const result = await saveAdminDish(
      parsed.data.input,
      staff.user.id,
      parsed.data.id,
    );
    revalidateCatalog();
    return { ok: true, data: result };
  } catch (error) {
    logger.error("admin.catalog.dish_save_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not save this dish. Please try again." };
  }
}

export async function saveProductAction(
  raw: unknown,
): Promise<Result<{ id: string }>> {
  const staff = await getStaffUser();
  if (!staff.ok) return staff;

  const parsed = saveProductPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check the product details.",
    };
  }

  try {
    const result = await saveAdminProduct(
      parsed.data.input,
      staff.user.id,
      parsed.data.id,
    );
    revalidateCatalog();
    return { ok: true, data: result };
  } catch (error) {
    logger.error("admin.catalog.product_save_failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return {
      ok: false,
      error: "Could not save this product. Please try again.",
    };
  }
}
