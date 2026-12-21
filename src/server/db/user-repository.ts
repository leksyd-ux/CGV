import { randomBytes } from "node:crypto";
import type { Address, DeliveryZone, Role, User } from "@prisma/client";
import { db } from "@/server/db/client";
import { logger } from "@/server/logger";

export type UserProfileSummary = Pick<
  User,
  | "id"
  | "supabaseUid"
  | "email"
  | "phone"
  | "phoneVerifiedAt"
  | "name"
  | "role"
  | "displayId"
  | "isComplaintHandler"
  | "marketingOptIn"
  | "privacyAcknowledgedAt"
  | "marketingConsentAt"
  | "onboardingCompletedAt"
  | "createdAt"
>;

const userProfileSelect = {
  id: true,
  supabaseUid: true,
  email: true,
  phone: true,
  phoneVerifiedAt: true,
  name: true,
  role: true,
  displayId: true,
  isComplaintHandler: true,
  marketingOptIn: true,
  privacyAcknowledgedAt: true,
  marketingConsentAt: true,
  onboardingCompletedAt: true,
  createdAt: true,
} as const;

export async function findUserById(
  userId: string,
): Promise<UserProfileSummary | null> {
  return db.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: userProfileSelect,
  });
}

export async function findActiveUserBySupabaseUid(
  supabaseUid: string,
): Promise<UserProfileSummary | null> {
  return db.user.findFirst({
    where: {
      supabaseUid,
      deletedAt: null,
    },
    select: userProfileSelect,
  });
}

export async function findUserByEmail(
  email: string,
): Promise<UserProfileSummary | null> {
  return db.user.findFirst({
    where: { email: email.trim().toLowerCase(), deletedAt: null },
    select: userProfileSelect,
  });
}

export async function countSuperAdmins(): Promise<number> {
  return db.user.count({
    where: { role: "SUPER_ADMIN", deletedAt: null },
  });
}

/**
 * One-time bootstrap for the first owner. Serializable isolation plus a second
 * SUPER_ADMIN check prevents two concurrent setup requests from both winning.
 */
export async function promoteFirstOwner(
  userId: string,
): Promise<{ promoted: true; previousRole: Role } | { promoted: false }> {
  return db.$transaction(
    async (tx) => {
      const existingOwner = await tx.user.count({
        where: { role: "SUPER_ADMIN", deletedAt: null },
      });
      if (existingOwner > 0) {
        return { promoted: false };
      }

      const user = await tx.user.findFirst({
        where: { id: userId, deletedAt: null },
        select: { role: true },
      });
      if (!user || user.role === "SUPER_ADMIN") {
        return { promoted: false };
      }

      await tx.user.update({
        where: { id: userId },
        data: { role: "SUPER_ADMIN" },
      });
      return { promoted: true, previousRole: user.role };
    },
    { isolationLevel: "Serializable" },
  );
}

export async function updateUserRole(
  userId: string,
  role: Role,
): Promise<{ ok: true; previousRole: Role } | { ok: false }> {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { role: true },
    });
    if (!user || user.role === role) {
      return { ok: false };
    }

    await tx.user.update({
      where: { id: userId },
      data: { role },
    });
    return { ok: true, previousRole: user.role };
  });
}

export type UpsertEmailUserResult =
  | { ok: true; data: UserProfileSummary }
  | { ok: false; reason: "identity_conflict" };

export async function upsertEmailUser(input: {
  supabaseUid: string;
  email: string;
}): Promise<UpsertEmailUserResult> {
  return db.$transaction(async (tx) => {
    const byUid = await tx.user.findUnique({
      where: { supabaseUid: input.supabaseUid },
      select: { id: true },
    });
    if (byUid) {
      const user = await tx.user.update({
        where: { supabaseUid: input.supabaseUid },
        data: { email: input.email },
        select: userProfileSelect,
      });
      return { ok: true, data: user };
    }

    const byEmail = await tx.user.findUnique({
      where: { email: input.email },
      select: { supabaseUid: true },
    });
    if (byEmail) {
      // SEC-03, R30: Never rebind an existing account to a different auth identity.
      // A matching email with a different supabaseUid is a conflict, not a merge.
      logger.warn("auth.user.identity_conflict", {
        supabaseUid: input.supabaseUid,
      });
      return { ok: false, reason: "identity_conflict" };
    }

    const user = await tx.user.create({
      data: {
        supabaseUid: input.supabaseUid,
        email: input.email,
        role: "CUSTOMER",
        displayId: randomBytes(6).toString("hex").toUpperCase(),
        marketingOptIn: false,
      },
      select: userProfileSelect,
    });
    return { ok: true, data: user };
  });
}

export async function updateUserMarketingOptIn(
  userId: string,
  marketingOptIn: boolean,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    // R39: Record when the marketing choice was made so consent is auditable.
    data: { marketingOptIn, marketingConsentAt: new Date() },
    select: userProfileSelect,
  });
}

export async function acknowledgeUserPrivacy(
  userId: string,
  acknowledgedAt: Date,
): Promise<UserProfileSummary> {
  // FR-049, R38: Persist privacy acknowledgement server-side (not only a cookie).
  return db.user.update({
    where: { id: userId },
    data: { privacyAcknowledgedAt: acknowledgedAt },
    select: userProfileSelect,
  });
}

export async function completeUserOnboarding(
  userId: string,
  completedAt: Date,
): Promise<UserProfileSummary> {
  // FR-004: Onboarding completion is app state held in the database, not in
  // user-editable Supabase metadata.
  return db.user.update({
    where: { id: userId },
    data: { onboardingCompletedAt: completedAt },
    select: userProfileSelect,
  });
}

export async function updateUserName(
  userId: string,
  name: string,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    data: { name },
    select: userProfileSelect,
  });
}

export async function updateUserPhone(
  userId: string,
  phone: string | null,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    data: { phone },
    select: userProfileSelect,
  });
}

export async function updateUserVerifiedPhone(
  userId: string,
  phone: string,
  verifiedAt: Date,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    data: { phone, phoneVerifiedAt: verifiedAt },
    select: userProfileSelect,
  });
}

export async function listActiveDeliveryZones(): Promise<
  Array<Pick<DeliveryZone, "id" | "name" | "feeKobo">>
> {
  return db.deliveryZone.findMany({
    where: { isActive: true },
    select: { id: true, name: true, feeKobo: true },
    orderBy: { name: "asc" },
  });
}

export async function listActiveDeliveryAreas(): Promise<
  Array<{ id: string; zoneId: string; name: string }>
> {
  return db.deliveryArea.findMany({
    where: { isActive: true, zone: { isActive: true } },
    select: { id: true, zoneId: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function findActiveAreaById(
  areaId: string,
): Promise<{ id: string; zoneId: string; name: string } | null> {
  return db.deliveryArea.findFirst({
    where: { id: areaId, isActive: true, zone: { isActive: true } },
    select: { id: true, zoneId: true, name: true },
  });
}

export async function findActiveZoneById(
  zoneId: string,
): Promise<Pick<DeliveryZone, "id" | "name"> | null> {
  return db.deliveryZone.findFirst({
    where: { id: zoneId, isActive: true },
    select: { id: true, name: true },
  });
}

export async function countUserAddresses(userId: string): Promise<number> {
  return db.address.count({ where: { userId } });
}

export async function createUserAddress(input: {
  userId: string;
  label: string;
  area: string;
  areaId?: string;
  street: string;
  landmark?: string;
  phone?: string;
  zoneId: string;
}): Promise<Address> {
  const existingCount = await db.address.count({
    where: { userId: input.userId },
  });
  return db.address.create({
    data: {
      userId: input.userId,
      label: input.label,
      area: input.area,
      areaId: input.areaId || null,
      street: input.street,
      landmark: input.landmark || null,
      phone: input.phone ?? "",
      zoneId: input.zoneId,
      isDefault: existingCount === 0,
    },
  });
}
