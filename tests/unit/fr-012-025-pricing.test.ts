import { describe, expect, it } from "vitest";
import {
  meetsOrderMinimum,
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

describe("overall order minimum", () => {
  it("applies one minimum to the whole order", () => {
    expect(meetsOrderMinimum(449_999)).toBe(false);
    expect(meetsOrderMinimum(450_000)).toBe(true);
    expect(meetsOrderMinimum(855_000)).toBe(true);
  });

  it("rejects a non-integer subtotal", () => {
    expect(() => meetsOrderMinimum(450_000.5)).toThrow(TypeError);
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

  it("always adds the zone delivery fee", () => {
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
    ).toBe(150_000);
  });
});

