// Money values are integer kobo (R1). Each constant names its PRD source.
// The admin sets the live cooked minimum; this is the A-02 default.

export const COOKED_MINIMUM_KOBO = 450_000; // FR-012, A-02
export const ORDER_MINIMUM_KOBO = COOKED_MINIMUM_KOBO; // Owner: one overall order minimum
export const PANTRY_MINIMUM_KOBO = 1_000_000; // Legacy MON-07 constant; no longer enforced
export const COD_CAP_KOBO = 5_000_000; // FR-025, A-03
export const FREE_DELIVERY_THRESHOLD_KOBO = 2_500_000; // R7, A-05
export const TWO_KG_ROUNDING_STEP_KOBO = 5_000; // R3, MON-05
