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

export function parseNairaToKobo(value: string): number | null {
  const normalized = value.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const [whole, fraction = ""] = normalized.split(".");
  const kobo = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) ? kobo : null;
}
