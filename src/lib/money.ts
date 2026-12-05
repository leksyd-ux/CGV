// R1, MON-01, MON-03: All money is stored and calculated as integer kobo.
// Convert to naira only at display time through this helper.

export function formatKoboAsNaira(amountKobo: number): string {
  if (!Number.isInteger(amountKobo)) {
    throw new TypeError("Amount must be an integer in kobo.");
  }

  const naira = (amountKobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return `₦${naira}`;
}
