import { describe, expect, it } from "vitest";
import {
  capacityEntrySchema,
  incidentInputSchema,
  setCapacitiesPayloadSchema,
  zoneInputSchema,
} from "@/features/admin/delivery-schemas";

describe("FR-027, FR-039 admin delivery validation", () => {
  it("FR-027 accepts a zone with an integer kobo fee", () => {
    expect(
      zoneInputSchema.safeParse({
        name: "Mainland",
        feeKobo: 150_000,
        isActive: true,
      }).success,
    ).toBe(true);
  });

  it("FR-027 rejects a negative or fractional fee", () => {
    expect(
      zoneInputSchema.safeParse({
        name: "Mainland",
        feeKobo: -1,
        isActive: true,
      }).success,
    ).toBe(false);
    expect(
      zoneInputSchema.safeParse({
        name: "Mainland",
        feeKobo: 150_000.5,
        isActive: true,
      }).success,
    ).toBe(false);
  });

  it("FR-039 accepts a whole-number capacity including zero", () => {
    expect(
      capacityEntrySchema.safeParse({
        windowId: "00000000-0000-4000-8000-000000000001",
        capacity: 0,
      }).success,
    ).toBe(true);
    expect(
      capacityEntrySchema.safeParse({
        windowId: "00000000-0000-4000-8000-000000000001",
        capacity: 12,
      }).success,
    ).toBe(true);
  });

  it("FR-039 rejects fractional or negative capacity", () => {
    expect(
      capacityEntrySchema.safeParse({
        windowId: "00000000-0000-4000-8000-000000000001",
        capacity: 1.5,
      }).success,
    ).toBe(false);
    expect(
      capacityEntrySchema.safeParse({
        windowId: "00000000-0000-4000-8000-000000000001",
        capacity: -1,
      }).success,
    ).toBe(false);
  });

  it("FR-039 requires a real date key", () => {
    expect(
      setCapacitiesPayloadSchema.safeParse({
        zoneId: "00000000-0000-4000-8000-000000000002",
        date: "2026-12-17",
        entries: [],
      }).success,
    ).toBe(true);
    expect(
      setCapacitiesPayloadSchema.safeParse({
        zoneId: "00000000-0000-4000-8000-000000000002",
        date: "17/12/2026",
        entries: [],
      }).success,
    ).toBe(false);
  });
});

describe("FR-050 food incident validation", () => {
  it("FR-050 accepts a dated description and action", () => {
    expect(
      incidentInputSchema.safeParse({
        occurredAt: "2026-12-17",
        description: "Packaging was damaged on arrival.",
        actionTaken: "Removed the item and alerted the kitchen.",
      }).success,
    ).toBe(true);
  });

  it("FR-050 rejects empty or short details", () => {
    expect(
      incidentInputSchema.safeParse({
        occurredAt: "2026-12-17",
        description: "short",
        actionTaken: "ok",
      }).success,
    ).toBe(false);
  });
});
