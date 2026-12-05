import type { Address, DeliveryZone, User } from "@prisma/client";
import { db } from "@/server/db/client";

export type UserProfileSummary = Pick<
  User,
  | "id"
  | "supabaseUid"
  | "email"
  | "phone"
  | "phoneVerifiedAt"
  | "name"
  | "role"
  | "marketingOptIn"
>;

export async function findActiveUserBySupabaseUid(
  supabaseUid: string,
): Promise<UserProfileSummary | null> {
  return db.user.findFirst({
    where: {
      supabaseUid,
      deletedAt: null,
    },
    select: {
      id: true,
      supabaseUid: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      name: true,
      role: true,
      marketingOptIn: true,
    },
  });
}

export async function upsertEmailUser(input: {
  supabaseUid: string;
  email: string;
}): Promise<UserProfileSummary> {
  return db.user.upsert({
    where: { supabaseUid: input.supabaseUid },
    update: { email: input.email },
    create: {
      supabaseUid: input.supabaseUid,
      email: input.email,
      role: "CUSTOMER",
      marketingOptIn: false,
    },
    select: {
      id: true,
      supabaseUid: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      name: true,
      role: true,
      marketingOptIn: true,
    },
  });
}

export async function updateUserMarketingOptIn(
  userId: string,
  marketingOptIn: boolean,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    data: { marketingOptIn },
    select: {
      id: true,
      supabaseUid: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      name: true,
      role: true,
      marketingOptIn: true,
    },
  });
}

export async function updateUserName(
  userId: string,
  name: string,
): Promise<UserProfileSummary> {
  return db.user.update({
    where: { id: userId },
    data: { name },
    select: {
      id: true,
      supabaseUid: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      name: true,
      role: true,
      marketingOptIn: true,
    },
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
    select: {
      id: true,
      supabaseUid: true,
      email: true,
      phone: true,
      phoneVerifiedAt: true,
      name: true,
      role: true,
      marketingOptIn: true,
    },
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
  street: string;
  landmark?: string;
  phone: string;
  zoneId: string;
}): Promise<Address> {
  return db.address.create({
    data: {
      userId: input.userId,
      label: input.label,
      area: input.area,
      street: input.street,
      landmark: input.landmark || null,
      phone: input.phone,
      zoneId: input.zoneId,
    },
  });
}
