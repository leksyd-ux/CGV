const DATE_FORMATTER = new Intl.DateTimeFormat("en-NG", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Format a stored timestamp for display. Returns null when no date is set. */
export function formatProfileDate(
  value: Date | null | undefined,
): string | null {
  if (!value) {
    return null;
  }
  return DATE_FORMATTER.format(value);
}
