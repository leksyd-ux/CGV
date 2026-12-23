import { db } from "@/server/db/client";
import type { AddressInput, UserAddressView } from "@/features/addresses/types";

const addressWithZoneSelect = {
  id: true,
  label: true,
  area: true,
  areaId: true,
  street: true,
  landmark: true,
  phone: true,
  isDefault: true,
  zoneId: true,
  createdAt: true,
  zone: { select: { id: true, name: true, feeKobo: true } },
  deliveryArea: { select: { name: true } },
} as const;

function toAddressView(row: {
  id: string;
  label: string;
  area: string;
  areaId: string | null;
  street: string;
  landmark: string | null;
  phone: string;
  isDefault: boolean;
  zoneId: string;
  createdAt: Date;
  zone: { id: string; name: string; feeKobo: number };
  deliveryArea: { name: string } | null;
}): UserAddressView {
  return {
    id: row.id,
    label: row.label,
    area: row.area,
    areaId: row.areaId,
    areaName: row.deliveryArea?.name ?? null,
    street: row.street,
    landmark: row.landmark,
    phone: row.phone,
    isDefault: row.isDefault,
    zoneId: row.zoneId,
    createdAt: row.createdAt,
    zone: row.zone,
  };
}

export async function listUserAddresses(
  userId: string,
): Promise<UserAddressView[]> {
  const rows = await db.address.findMany({
    where: { userId },
    select: addressWithZoneSelect,
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
  });
  return rows.map(toAddressView);
}

export async function findUserAddress(
  userId: string,
  addressId: string,
): Promise<UserAddressView | null> {
  const row = await db.address.findFirst({
    where: { id: addressId, userId },
    select: addressWithZoneSelect,
  });
  return row ? toAddressView(row) : null;
}

export async function updateUserAddress(
  userId: string,
  addressId: string,
  input: AddressInput,
): Promise<boolean> {
  const result = await db.address.updateMany({
    // SEC-04: scope the write to the caller so another user's id cannot match.
    where: { id: addressId, userId },
    data: {
      label: input.label,
      area: input.area,
      areaId: input.areaId || null,
      street: input.street,
      landmark: input.landmark || null,
      phone: input.phone ?? "",
      zoneId: input.zoneId,
    },
  });
  return result.count === 1;
}

export async function setDefaultUserAddress(
  userId: string,
  addressId: string,
): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const owned = await tx.address.findFirst({
      where: { id: addressId, userId },
      select: { id: true },
    });
    if (!owned) return false;

    await tx.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
    await tx.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    });
    return true;
  });
}

export async function deleteUserAddress(
  userId: string,
  addressId: string,
): Promise<boolean> {
  const result = await db.address.deleteMany({
    where: { id: addressId, userId },
  });
  return result.count === 1;
}

export async function countOrdersForAddress(
  addressId: string,
): Promise<number> {
  return db.order.count({ where: { addressId } });
}
