import {
  ORDER_MINIMUM_KOBO,
  TWO_KG_ROUNDING_STEP_KOBO,
} from "@/config/pricing";

function assertKobo(value: number, field: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${field} must be a non-negative integer in kobo.`);
  }
}

/**
 * R3, MON-05: 2 kg = 2 x 1 kg x 0.95, rounded to the nearest NGN 50.
 * Halfway values round up. The result is stored by the admin write path.
 */
export function resolveTwoKgPriceKobo(price1KgKobo: number): number {
  if (!Number.isInteger(price1KgKobo) || price1KgKobo <= 0) {
    throw new TypeError("1 kg price must be a positive integer in kobo.");
  }

  const discounted = Math.round((price1KgKobo * 190) / 100);
  return (
    Math.round(discounted / TWO_KG_ROUNDING_STEP_KOBO) *
    TWO_KG_ROUNDING_STEP_KOBO
  );
}

/** One overall order minimum. Kitchen and Pantry items both count toward it. */
export function meetsOrderMinimum(orderSubtotalKobo: number): boolean {
  assertKobo(orderSubtotalKobo, "Order subtotal");
  return orderSubtotalKobo >= ORDER_MINIMUM_KOBO;
}

/** Delivery fee is the chosen zone's fee. */
export function resolveDeliveryFeeKobo(input: {
  zoneFeeKobo: number;
  combinedSubtotalKobo?: number;
}): number {
  assertKobo(input.zoneFeeKobo, "Zone fee");
  return input.zoneFeeKobo;
}
