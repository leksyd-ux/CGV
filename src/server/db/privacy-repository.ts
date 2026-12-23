import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { Result } from "@/lib/result";
import { writeAudit } from "@/server/audit/write";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";

export type ErasedUserData = {
  addressesAnonymized: number;
  addressesDeleted: number;
  cartsDeleted: number;
  notificationsDeleted: number;
  rateLimitsDeleted: number;
};

function userRateLimitKeys(
  email: string | null,
  phone: string | null,
): string[] {
  const keys: string[] = [];
  if (email) {
    const normalized = email.trim().toLowerCase();
    keys.push(`email_resend:${normalized}`, `fail_login:${normalized}`);
  }
  if (phone) {
    keys.push(`otp_send:${phone}`, `fail_otp:${phone}`);
  }
  return keys;
}

async function hasCompletionAudit(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<boolean> {
  const audit = await tx.auditLog.findFirst({
    where: {
      action: "ACCOUNT_DELETED",
      targetType: "User",
      targetId: userId,
    },
    select: { id: true },
  });
  return Boolean(audit);
}

/**
 * R40, FR-049: erase account properties while retaining order, payment, and
 * audit records required by law. The User row stays as the legal-link anchor.
 */
export async function eraseUserData(
  userId: string,
  now = new Date(),
): Promise<Result<ErasedUserData>> {
  try {
    return await db.$transaction(
      async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: userId },
          select: { email: true, phone: true },
        });
        if (!user) {
          return { ok: false, error: "Account not found." };
        }
        if (await hasCompletionAudit(tx, userId)) {
          return {
            ok: true,
            data: {
              addressesAnonymized: 0,
              addressesDeleted: 0,
              cartsDeleted: 0,
              notificationsDeleted: 0,
              rateLimitsDeleted: 0,
            },
          };
        }

        const orderAddresses = await tx.order.findMany({
          where: { userId },
          select: { addressId: true },
        });
        const retainedAddressIds = [
          ...new Set(orderAddresses.map((order) => order.addressId)),
        ];

        const addressesDeleted = await tx.address.deleteMany({
          where: { userId, id: { notIn: retainedAddressIds } },
        });
        const addressesAnonymized = await tx.address.updateMany({
          where: { userId, id: { in: retainedAddressIds } },
          data: {
            label: "Deleted",
            area: "Deleted",
            street: "Deleted",
            landmark: null,
            phone: "REMOVED",
            areaId: null,
          },
        });
        const cartsDeleted = await tx.cart.deleteMany({ where: { userId } });
        const notificationsDeleted = await tx.notification.deleteMany({
          where: { userId },
        });
        const rateLimitsDeleted = await tx.rateLimit.deleteMany({
          where: { key: { in: userRateLimitKeys(user.email, user.phone) } },
        });

        await tx.itemTag.updateMany({
          where: { reviewedById: userId },
          data: { reviewedById: null },
        });
        await tx.deliveryJob.updateMany({
          where: { riderId: userId },
          data: { riderId: null },
        });
        await tx.refundClaim.updateMany({
          where: { decidedById: userId },
          data: { decidedById: null },
        });

        await tx.user.update({
          where: { id: userId },
          data: {
            email: null,
            phone: null,
            phoneVerifiedAt: null,
            name: null,
            role: "CUSTOMER",
            marketingOptIn: false,
            privacyAcknowledgedAt: null,
            marketingConsentAt: null,
            onboardingCompletedAt: null,
            supabaseUid: randomUUID(),
            deletedAt: now,
          },
        });

        await writeAudit(
          {
            actorType: "USER",
            actorId: userId,
            action: "ACCOUNT_DELETED",
            targetType: "User",
            targetId: userId,
            after: {
              addressesAnonymized: addressesAnonymized.count,
              addressesDeleted: addressesDeleted.count,
              cartsDeleted: cartsDeleted.count,
              notificationsDeleted: notificationsDeleted.count,
              rateLimitsDeleted: rateLimitsDeleted.count,
            },
          },
          tx,
        );

        return {
          ok: true,
          data: {
            addressesAnonymized: addressesAnonymized.count,
            addressesDeleted: addressesDeleted.count,
            cartsDeleted: cartsDeleted.count,
            notificationsDeleted: notificationsDeleted.count,
            rateLimitsDeleted: rateLimitsDeleted.count,
          },
        };
      },
      { maxWait: 10_000, timeout: 20_000 },
    );
  } catch (error) {
    logger.error("privacy.erase_user_data.failed", {
      reason: error instanceof Error ? error.message : "unknown",
    });
    return { ok: false, error: "Could not delete account data." };
  }
}

export async function listDeletedUserIds(limit = 100): Promise<string[]> {
  const users = await db.user.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true },
    orderBy: { deletedAt: "asc" },
    take: limit,
  });
  return users.map((user) => user.id);
}

export type StaleAuthUser = {
  id: string;
  supabaseUid: string;
};

export async function listUsersMissingFromAuth(
  authUserIds: ReadonlySet<string>,
  limit = 100,
): Promise<StaleAuthUser[]> {
  const users = await db.user.findMany({
    where: { deletedAt: null },
    select: { id: true, supabaseUid: true },
    orderBy: { createdAt: "asc" },
  });
  return users
    .filter((user) => !authUserIds.has(user.supabaseUid))
    .slice(0, limit);
}
