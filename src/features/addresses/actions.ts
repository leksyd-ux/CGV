"use server";

import {
  addAddress,
  editAddress,
  removeAddress,
  setDefaultAddress,
} from "@/features/addresses/service";
import {
  addressIdSchema,
  addressInputSchema,
  updateAddressSchema,
} from "@/features/addresses/schemas";
import type { UserAddressView } from "@/features/addresses/types";
import type { Result } from "@/lib/result";
import { writeAuditBestEffort } from "@/server/audit/write";
import { getCurrentUserSession } from "@/server/auth/session";
import { logger } from "@/server/logger";

function logFailure(action: string, error: unknown): void {
  logger.error("addresses.action.failed", {
    action,
    reason: error instanceof Error ? error.message : "unknown",
  });
}

async function getAddressOwner(): Promise<Result<{ userId: string }>> {
  const user = await getCurrentUserSession();
  if (!user) {
    return { ok: false, error: "Please sign in to continue." };
  }
  if (!user.privacyAcknowledgedAt) {
    return {
      ok: false,
      error: "Please acknowledge the privacy notice before saving an address.",
    };
  }
  return { ok: true, data: { userId: user.id } };
}

export async function createAddressAction(
  raw: unknown,
): Promise<Result<UserAddressView[]>> {
  const owner = await getAddressOwner();
  if (!owner.ok) return owner;

  const parsed = addressInputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your address details.",
    };
  }

  try {
    const result = await addAddress({
      userId: owner.data.userId,
      address: parsed.data,
    });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: owner.data.userId,
        action: "ADDRESS_CREATED",
        targetType: "User",
        targetId: owner.data.userId,
        after: { count: result.data.length },
      });
    }
    return result;
  } catch (error) {
    logFailure("create", error);
    return {
      ok: false,
      error: "Could not save this address. Please try again.",
    };
  }
}

export async function updateAddressAction(
  raw: unknown,
): Promise<Result<UserAddressView[]>> {
  const owner = await getAddressOwner();
  if (!owner.ok) return owner;

  const parsed = updateAddressSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check your address details.",
    };
  }

  const { addressId, ...address } = parsed.data;
  try {
    const result = await editAddress({
      userId: owner.data.userId,
      addressId,
      address,
    });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: owner.data.userId,
        action: "ADDRESS_UPDATED",
        targetType: "Address",
        targetId: addressId,
      });
    }
    return result;
  } catch (error) {
    logFailure("update", error);
    return {
      ok: false,
      error: "Could not update this address. Please try again.",
    };
  }
}

export async function deleteAddressAction(
  raw: unknown,
): Promise<Result<UserAddressView[]>> {
  const owner = await getAddressOwner();
  if (!owner.ok) return owner;

  const parsed = addressIdSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid address." };
  }

  try {
    const result = await removeAddress({
      userId: owner.data.userId,
      addressId: parsed.data.addressId,
    });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: owner.data.userId,
        action: "ADDRESS_DELETED",
        targetType: "Address",
        targetId: parsed.data.addressId,
      });
    }
    return result;
  } catch (error) {
    logFailure("delete", error);
    return {
      ok: false,
      error: "Could not delete this address. Please try again.",
    };
  }
}

export async function setDefaultAddressAction(
  raw: unknown,
): Promise<Result<UserAddressView[]>> {
  const owner = await getAddressOwner();
  if (!owner.ok) return owner;

  const parsed = addressIdSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Choose a valid address." };
  }

  try {
    const result = await setDefaultAddress({
      userId: owner.data.userId,
      addressId: parsed.data.addressId,
    });
    if (result.ok) {
      await writeAuditBestEffort({
        actorType: "USER",
        actorId: owner.data.userId,
        action: "ADDRESS_DEFAULT_SET",
        targetType: "Address",
        targetId: parsed.data.addressId,
      });
    }
    return result;
  } catch (error) {
    logFailure("set_default", error);
    return {
      ok: false,
      error: "Could not update the default address. Please try again.",
    };
  }
}
