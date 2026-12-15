import {
  COD_CAP_KOBO,
  COOKED_MINIMUM_KOBO,
  FREE_DELIVERY_THRESHOLD_KOBO,
  PANTRY_MINIMUM_KOBO,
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

/** FR-012, R4: a cooked order must reach the price of one 1 kg bowl. */
export function meetsCookedMinimum(cookedSubtotalKobo: number): boolean {
  assertKobo(cookedSubtotalKobo, "Cooked subtotal");
  return cookedSubtotalKobo >= COOKED_MINIMUM_KOBO;
}

/** MON-07, PRD 8.4 rule 5: a pantry basket must reach ₦10,000. */
export function meetsPantryMinimum(pantrySubtotalKobo: number): boolean {
  assertKobo(pantrySubtotalKobo, "Pantry subtotal");
  return pantrySubtotalKobo >= PANTRY_MINIMUM_KOBO;
}

/**
 * R7, MON-09: delivery is free above the combined-order threshold.
 * The fee itself always comes from the customer's DeliveryZone.
 */
export function resolveDeliveryFeeKobo(input: {
  zoneFeeKobo: number;
  combinedSubtotalKobo: number;
}): number {
  assertKobo(input.zoneFeeKobo, "Zone fee");
  assertKobo(input.combinedSubtotalKobo, "Combined subtotal");

  if (input.combinedSubtotalKobo > FREE_DELIVERY_THRESHOLD_KOBO) {
    return 0;
  }
  return input.zoneFeeKobo;
}

/** FR-025, R5: COD only when every item is cooked and the total is capped. */
export function isCodEligible(input: {
  hasCooked: boolean;
  hasPantry: boolean;
  totalKobo: number;
}): boolean {
  assertKobo(input.totalKobo, "Order total");
  return input.hasCooked && !input.hasPantry && input.totalKobo <= COD_CAP_KOBO;
}
