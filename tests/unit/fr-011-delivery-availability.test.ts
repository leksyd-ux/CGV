import { describe, expect, it, vi } from "vitest";
import type { UserAddressView } from "@/features/addresses/types";
import {
  loadDeliveryAvailability,
  type AvailabilityStore,
} from "@/features/checkout/availability";
import type { WindowWithCapacity } from "@/server/db/delivery-repository";

const address: UserAddressView = {
  id: "address-1",
  label: "Home",
  area: "Yaba",
  street: "12 Herbert Macaulay Way",
  landmark: null,
  phone: "+2348012345678",
  isDefault: false,
  zoneId: "zone-1",
  createdAt: new Date("2026-12-13T10:00:00.000Z"),
  zone: { id: "zone-1", name: "Mainland", feeKobo: 150_000 },
};

function makeWindow(
  id: string,
  capacity: number,
  reserved: number,
): WindowWithCapacity {
  return {
    id,
    label: "08:00-10:00",
    startTime: new Date("1970-01-01T08:00:00.000Z"),
    endTime: new Date("1970-01-01T10:00:00.000Z"),
    capacity,
    reserved,
  };
}

describe("FR-011 delivery availability", () => {
  const now = new Date("2026-12-16T11:00:00.000Z"); // Wed 12:00 Lagos -> Sat

  function store(
    windows: WindowWithCapacity[],
    overrides: Partial<AvailabilityStore> = {},
  ): AvailabilityStore {
    return {
      findAddress: vi.fn(async () => address),
      listWindows: vi.fn(async () => windows),
      ...overrides,
    };
  }

  it("FR-011 shows only windows with remaining capacity for the next date", async () => {
    const result = await loadDeliveryAvailability(
      { userId: "user-1", addressId: address.id },
      store([
        makeWindow("w1", 20, 18),
        makeWindow("w2", 10, 10),
        makeWindow("w3", 0, 0),
      ]),
      now,
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.data.date).toBe("2026-12-19");
    expect(result.data.dateLabel).toContain("Saturday");
    expect(result.data.windows).toHaveLength(1);
    expect(result.data.windows[0]).toMatchObject({
      id: "w1",
      remaining: 2,
      startTime: "08:00",
      endTime: "10:00",
    });
  });

  it("FR-011 rejects an address the caller does not own", async () => {
    const result = await loadDeliveryAvailability(
      { userId: "user-1", addressId: address.id },
      store([], { findAddress: vi.fn(async () => null) }),
      now,
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("Choose a delivery address.");
  });

  it("FR-011 returns an empty window list when no capacity is set", async () => {
    const result = await loadDeliveryAvailability(
      { userId: "user-1", addressId: address.id },
      store([makeWindow("w1", 0, 0)]),
      now,
    );

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.windows).toEqual([]);
  });
});
