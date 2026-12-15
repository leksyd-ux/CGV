import { describe, expect, it } from "vitest";
import {
  isCodEligible,
  meetsCookedMinimum,
  meetsPantryMinimum,
  resolveDeliveryFeeKobo,
  resolveTwoKgPriceKobo,
} from "@/features/checkout/pricing";

describe("R3, MON-05 two-kilogram bulk price", () => {
  it("R3 computes the PRD example: 450,000 kobo gives 855,000 kobo", () => {
    expect(resolveTwoKgPriceKobo(450_000)).toBe(855_000);
  });

  it("R3 rounds to the nearest NGN 50 and rounds halfway up", () => {
    expect(resolveTwoKgPriceKobo(500_000)).toBe(950_000);
    expect(resolveTwoKgPriceKobo(333_333)).toBe(635_000);
  });

  it("R3 rejects a non-integer or non-positive 1 kg price", () => {
    expect(() => resolveTwoKgPriceKobo(450_000.5)).toThrow(TypeError);
    expect(() => resolveTwoKgPriceKobo(0)).toThrow(TypeError);
  });
});

describe("FR-012, R4 cooked minimum", () => {
  it("FR-012 blocks a cooked subtotal below one 1 kg bowl", () => {
    expect(meetsCookedMinimum(449_999)).toBe(false);
    expect(meetsCookedMinimum(450_000)).toBe(true);
    expect(meetsCookedMinimum(855_000)).toBe(true);
  });

  it("FR-012 rejects a non-integer subtotal", () => {
    expect(() => meetsCookedMinimum(450_000.5)).toThrow(TypeError);
  });
});

describe("MON-07 pantry minimum", () => {
  it("MON-07 blocks a pantry basket below ₦10,000", () => {
    expect(meetsPantryMinimum(999_999)).toBe(false);
    expect(meetsPantryMinimum(1_000_000)).toBe(true);
  });

  it("MON-07 rejects a non-integer subtotal", () => {
    expect(() => meetsPantryMinimum(1_000_000.5)).toThrow(TypeError);
  });
});

describe("FR-027, R7 delivery fee and free-delivery threshold", () => {
  it("FR-027 returns the zone fee below the free-delivery threshold", () => {
    expect(
      resolveDeliveryFeeKobo({
        zoneFeeKobo: 150_000,
        combinedSubtotalKobo: 1_000_000,
      }),
    ).toBe(150_000);
  });

  it("R7 makes delivery free only above 2,500,000 kobo", () => {
    expect(
      resolveDeliveryFeeKobo({
        zoneFeeKobo: 150_000,
        combinedSubtotalKobo: 2_500_000,
      }),
    ).toBe(150_000);
    expect(
      resolveDeliveryFeeKobo({
        zoneFeeKobo: 150_000,
        combinedSubtotalKobo: 2_500_001,
      }),
    ).toBe(0);
  });
});

describe("FR-025, R5 cash on delivery eligibility", () => {
  it("FR-025 offers COD only for an all-cooked order", () => {
    expect(
      isCodEligible({ hasCooked: true, hasPantry: false, totalKobo: 900_000 }),
    ).toBe(true);
    expect(
      isCodEligible({ hasCooked: true, hasPantry: true, totalKobo: 900_000 }),
    ).toBe(false);
    expect(
      isCodEligible({ hasCooked: false, hasPantry: true, totalKobo: 900_000 }),
    ).toBe(false);
  });

  it("FR-025 blocks COD above 5,000,000 kobo", () => {
    expect(
      isCodEligible({
        hasCooked: true,
        hasPantry: false,
        totalKobo: 5_000_000,
      }),
    ).toBe(true);
    expect(
      isCodEligible({
        hasCooked: true,
        hasPantry: false,
        totalKobo: 5_000_001,
      }),
    ).toBe(false);
  });
});
