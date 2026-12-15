import type {
  AdminArea,
  AdminCapacityRow,
  AdminWindow,
  AdminZone,
} from "@/features/admin/delivery-types";
import type {
  AreaInput,
  CapacityEntry,
  ZoneInput,
} from "@/features/admin/delivery-schemas";
import {
  createAdminArea,
  createAdminZone,
  findAdminZone,
  listAdminAreas,
  listAdminWindows,
  listAdminZones,
  listZoneCapacity,
  seedZoneWindows,
  setWindowCapacities,
  updateAdminArea,
  updateAdminZone,
} from "@/server/db/admin-delivery-repository";

export async function getAdminZones(): Promise<AdminZone[]> {
  return listAdminZones();
}

export async function getAdminZone(id: string): Promise<AdminZone | null> {
  return findAdminZone(id);
}

export async function getAdminWindows(zoneId: string): Promise<AdminWindow[]> {
  return listAdminWindows(zoneId);
}

export async function getAdminAreas(zoneId: string): Promise<AdminArea[]> {
  return listAdminAreas(zoneId);
}

export async function saveAdminArea(
  input: AreaInput,
  actorId: string,
  areaId?: string,
): Promise<{ id: string }> {
  if (areaId) {
    return updateAdminArea(areaId, input, actorId);
  }
  return createAdminArea(input.zoneId, input, actorId);
}

export async function getZoneCapacity(
  zoneId: string,
  date: Date,
): Promise<AdminCapacityRow[]> {
  return listZoneCapacity(zoneId, date);
}

export async function saveAdminZone(
  input: ZoneInput,
  actorId: string,
  zoneId?: string,
): Promise<{ id: string }> {
  if (zoneId) {
    return updateAdminZone(zoneId, input, actorId);
  }
  return createAdminZone(input, actorId);
}

export async function saveZoneWindows(
  zoneId: string,
  actorId: string,
): Promise<{ id: string }> {
  return seedZoneWindows(zoneId, actorId);
}

export async function saveCapacities(input: {
  zoneId: string;
  date: Date;
  entries: CapacityEntry[];
  actorId: string;
}): Promise<void> {
  await setWindowCapacities(input);
}
