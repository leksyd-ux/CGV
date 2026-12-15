import {
  EMPTY_ZONES_MESSAGE,
  MAX_ADDRESSES_PER_USER,
} from "@/features/addresses/constants";
import type { AddressInput, UserAddressView } from "@/features/addresses/types";
import type { Result } from "@/lib/result";
import {
  countOrdersForAddress,
  deleteUserAddress,
  findUserAddress,
  listUserAddresses,
  setDefaultUserAddress,
  updateUserAddress,
} from "@/server/db/address-repository";
import {
  countUserAddresses,
  createUserAddress,
  findActiveAreaById,
  findActiveZoneById,
} from "@/server/db/user-repository";

export type AddressStore = {
  list: (userId: string) => Promise<UserAddressView[]>;
  find: (userId: string, addressId: string) => Promise<UserAddressView | null>;
  count: (userId: string) => Promise<number>;
  findActiveZone: (
    zoneId: string,
  ) => Promise<{ id: string; name: string } | null>;
  findActiveArea?: (
    areaId: string,
  ) => Promise<{ id: string; zoneId: string; name: string } | null>;
  create: (input: AddressInput & { userId: string }) => Promise<{ id: string }>;
  update: (
    userId: string,
    addressId: string,
    input: AddressInput,
  ) => Promise<boolean>;
  remove: (userId: string, addressId: string) => Promise<boolean>;
  countOrders: (addressId: string) => Promise<number>;
};

const defaultStore: AddressStore = {
  list: listUserAddresses,
  find: findUserAddress,
  count: countUserAddresses,
  findActiveZone: findActiveZoneById,
  findActiveArea: findActiveAreaById,
  create: createUserAddress,
  update: updateUserAddress,
  remove: deleteUserAddress,
  countOrders: countOrdersForAddress,
};

export async function getAddressBook(
  userId: string,
  store: AddressStore = defaultStore,
): Promise<UserAddressView[]> {
  return store.list(userId);
}

async function normalizeAddress(
  input: AddressInput,
  store: AddressStore,
): Promise<Result<AddressInput>> {
  const zone = await store.findActiveZone(input.zoneId);
  if (!zone) {
    return { ok: false, error: EMPTY_ZONES_MESSAGE };
  }

  if (input.areaId) {
    const area = store.findActiveArea
      ? await store.findActiveArea(input.areaId)
      : null;
    if (!area || area.zoneId !== input.zoneId) {
      return {
        ok: false,
        error: "Choose an area that belongs to this delivery zone.",
      };
    }
    return { ok: true, data: { ...input, area: area.name } };
  }

  return { ok: true, data: input };
}

export async function addAddress(
  input: { userId: string; address: AddressInput },
  store: AddressStore = defaultStore,
): Promise<Result<UserAddressView[]>> {
  const normalized = await normalizeAddress(input.address, store);
  if (!normalized.ok) return normalized;

  const existingCount = await store.count(input.userId);
  if (existingCount >= MAX_ADDRESSES_PER_USER) {
    return {
      ok: false,
      error: `You can save up to ${MAX_ADDRESSES_PER_USER} delivery addresses.`,
    };
  }

  await store.create({ userId: input.userId, ...normalized.data });
  return { ok: true, data: await store.list(input.userId) };
}

export async function editAddress(
  input: { userId: string; addressId: string; address: AddressInput },
  store: AddressStore = defaultStore,
): Promise<Result<UserAddressView[]>> {
  const normalized = await normalizeAddress(input.address, store);
  if (!normalized.ok) return normalized;

  const updated = await store.update(
    input.userId,
    input.addressId,
    normalized.data,
  );
  if (!updated) {
    return { ok: false, error: "This address is no longer on your account." };
  }

  return { ok: true, data: await store.list(input.userId) };
}

export async function removeAddress(
  input: { userId: string; addressId: string },
  store: AddressStore = defaultStore,
): Promise<Result<UserAddressView[]>> {
  // SEC-04: prove ownership before revealing anything about the address.
  const owned = await store.find(input.userId, input.addressId);
  if (!owned) {
    return { ok: false, error: "This address is no longer on your account." };
  }

  const orderCount = await store.countOrders(input.addressId);
  if (orderCount > 0) {
    return {
      ok: false,
      error: "This address is used by an order and cannot be deleted.",
    };
  }

  const removed = await store.remove(input.userId, input.addressId);
  if (!removed) {
    return { ok: false, error: "This address is no longer on your account." };
  }

  return { ok: true, data: await store.list(input.userId) };
}

export async function setDefaultAddress(input: {
  userId: string;
  addressId: string;
}): Promise<Result<UserAddressView[]>> {
  const owned = await findUserAddress(input.userId, input.addressId);
  if (!owned) {
    return { ok: false, error: "This address is no longer on your account." };
  }
  const updated = await setDefaultUserAddress(input.userId, input.addressId);
  if (!updated) {
    return { ok: false, error: "Could not update the default address." };
  }
  return { ok: true, data: await listUserAddresses(input.userId) };
}
