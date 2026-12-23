import { describe, expect, it, vi } from "vitest";
import { MAX_ADDRESSES_PER_USER } from "@/features/addresses/constants";
import {
  addAddress,
  editAddress,
  removeAddress,
  type AddressStore,
} from "@/features/addresses/service";
import type { AddressInput, UserAddressView } from "@/features/addresses/types";

const addressInput: AddressInput = {
  label: "Home",
  area: "Yaba",
  street: "12 Herbert Macaulay Way",
  phone: "+2348012345678",
  zoneId: "00000000-0000-0000-0000-000000000010",
};

function addressView(id: string): UserAddressView {
  return {
    id,
    ...addressInput,
    phone: addressInput.phone ?? "",
    landmark: null,
    isDefault: false,
    createdAt: new Date("2026-12-12T10:00:00.000Z"),
    zone: { id: addressInput.zoneId, name: "Mainland", feeKobo: 150_000 },
  };
}

function createStore(overrides: Partial<AddressStore> = {}): AddressStore {
  return {
    list: vi.fn(async () => []),
    find: vi.fn(async () => addressView("address-1")),
    count: vi.fn(async () => 0),
    findActiveZone: vi.fn(async () => ({
      id: addressInput.zoneId,
      name: "Mainland",
    })),
    create: vi.fn(async () => ({ id: "address-1" })),
    update: vi.fn(async () => true),
    remove: vi.fn(async () => true),
    countOrders: vi.fn(async () => 0),
    ...overrides,
  };
}

describe("FR-004 add addresses", () => {
  it("FR-004 rejects a zone that is not active", async () => {
    const store = createStore({ findActiveZone: vi.fn(async () => null) });
    const result = await addAddress(
      { userId: "user-1", address: addressInput },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("Delivery areas are not set up yet.");
    }
    expect(store.create).not.toHaveBeenCalled();
  });

  it("FR-004, A-25 rejects a sixth address", async () => {
    const store = createStore({
      count: vi.fn(async () => MAX_ADDRESSES_PER_USER),
    });
    const result = await addAddress(
      { userId: "user-1", address: addressInput },
      store,
    );

    expect(result.ok).toBe(false);
    expect(store.create).not.toHaveBeenCalled();
  });

  it("FR-004 saves an address and returns the refreshed list", async () => {
    const created = addressView("address-1");
    const store = createStore({
      list: vi.fn(async () => [created]),
    });
    const result = await addAddress(
      { userId: "user-1", address: addressInput },
      store,
    );

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data[0]?.id).toBe("address-1");
    expect(store.create).toHaveBeenCalledWith({
      userId: "user-1",
      ...addressInput,
    });
  });
});

describe("FR-004 edit and delete addresses", () => {
  it("FR-004 refuses to edit an address the caller does not own", async () => {
    const store = createStore({ update: vi.fn(async () => false) });
    const result = await editAddress(
      { userId: "user-1", addressId: "address-x", address: addressInput },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("This address is no longer on your account.");
    }
  });

  it("FR-004 updates an address", async () => {
    const updated = addressView("address-1");
    const store = createStore({ list: vi.fn(async () => [updated]) });
    const result = await editAddress(
      { userId: "user-1", addressId: "address-1", address: addressInput },
      store,
    );

    expect(result.ok).toBe(true);
    expect(store.update).toHaveBeenCalledWith(
      "user-1",
      "address-1",
      addressInput,
    );
  });

  it("FR-004 refuses to delete an address the caller does not own", async () => {
    const store = createStore({ find: vi.fn(async () => null) });
    const result = await removeAddress(
      { userId: "user-1", addressId: "address-x" },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("This address is no longer on your account.");
    }
    expect(store.countOrders).not.toHaveBeenCalled();
  });

  it("FR-004 blocks deleting an address used by an order", async () => {
    const store = createStore({ countOrders: vi.fn(async () => 1) });
    const result = await removeAddress(
      { userId: "user-1", addressId: "address-1" },
      store,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe(
        "This address is used by an order and cannot be deleted.",
      );
    }
    expect(store.remove).not.toHaveBeenCalled();
  });

  it("FR-004 deletes an unused address", async () => {
    const store = createStore({ list: vi.fn(async () => []) });
    const result = await removeAddress(
      { userId: "user-1", addressId: "address-1" },
      store,
    );

    expect(result.ok).toBe(true);
    expect(store.remove).toHaveBeenCalledWith("user-1", "address-1");
  });
});
