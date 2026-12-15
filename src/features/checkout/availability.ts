import type { UserAddressView } from "@/features/addresses/types";
import {
  formatDeliveryDate,
  getNextDeliveryDate,
  toDateKey,
} from "@/lib/lagos-delivery";
import type { Result } from "@/lib/result";
import { findUserAddress } from "@/server/db/address-repository";
import {
  listZoneWindowsForDate,
  type WindowWithCapacity,
} from "@/server/db/delivery-repository";

import type { DeliveryAvailability } from "@/features/checkout/types";

export type AvailabilityStore = {
  findAddress: (
    userId: string,
    addressId: string,
  ) => Promise<UserAddressView | null>;
  listWindows: (zoneId: string, date: Date) => Promise<WindowWithCapacity[]>;
};

const defaultStore: AvailabilityStore = {
  findAddress: findUserAddress,
  listWindows: listZoneWindowsForDate,
};

export async function loadDeliveryAvailability(
  input: { userId: string; addressId: string },
  store: AvailabilityStore = defaultStore,
  now = new Date(),
): Promise<Result<DeliveryAvailability>> {
  const address = await store.findAddress(input.userId, input.addressId);
  if (!address) {
    return { ok: false, error: "Choose a delivery address." };
  }

  const next = getNextDeliveryDate(now);
  const windows = await store.listWindows(address.zoneId, next.date);

  return {
    ok: true,
    data: {
      date: toDateKey(next.date),
      dateLabel: formatDeliveryDate(next.date),
      windows: windows
        .map((window) => ({
          id: window.id,
          label: window.label,
          startTime: window.startTime.toISOString().slice(11, 16),
          endTime: window.endTime.toISOString().slice(11, 16),
          remaining: Math.max(0, window.capacity - window.reserved),
        }))
        .filter((window) => window.remaining > 0),
    },
  };
}
