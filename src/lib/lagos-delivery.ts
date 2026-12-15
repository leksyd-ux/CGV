// Owner delivery schedule (Africa/Lagos, WAT, no DST):
// - Monday 00:00 to Wednesday 12:00 -> Thursday
// - Wednesday 12:00 to Friday 12:00 -> Saturday
// - Friday 12:00 to Sunday 24:00 -> Monday
// Times are Lagos local, not the server's UTC clock.

const LAGOS_TIME_ZONE = "Africa/Lagos";
const CUTOFF_MINUTES = 12 * 60;

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

type LagosParts = {
  year: number;
  month: number;
  day: number;
  weekday: string;
  minutes: number;
};

function lagosParts(now: Date): LagosParts {
  const parts = new Intl.DateTimeFormat("en-NG", {
    timeZone: LAGOS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const value = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
    weekday: value("weekday"),
    minutes: Number(value("hour")) * 60 + Number(value("minute")),
  };
}

export type NextDeliveryDate = {
  // UTC midnight of the Lagos calendar date. DeliveryWindowCapacity.date uses
  // a date-only column, so this is the stable key for the chosen day.
  date: Date;
  weekday: "Thursday" | "Saturday" | "Monday";
};

export function getNextDeliveryDate(now = new Date()): NextDeliveryDate {
  const parts = lagosParts(now);
  const weekday = WEEKDAY_INDEX[parts.weekday] ?? 0;
  const base = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));

  let targetWeekday: 1 | 4 | 6;
  if (weekday === 0) {
    targetWeekday = 1; // Sunday -> Monday
  } else if (weekday === 1 || weekday === 2) {
    targetWeekday = 4; // Monday/Tuesday -> Thursday
  } else if (weekday === 3) {
    targetWeekday = parts.minutes < CUTOFF_MINUTES ? 4 : 6; // Wednesday
  } else if (weekday === 4) {
    targetWeekday = 6; // Thursday -> Saturday
  } else if (weekday === 5) {
    targetWeekday = parts.minutes < CUTOFF_MINUTES ? 6 : 1; // Friday
  } else {
    targetWeekday = 1; // Saturday -> Monday
  }

  const delta = (targetWeekday - weekday + 7) % 7 || 7;
  const date = new Date(base);
  date.setUTCDate(date.getUTCDate() + delta);

  const weekdayName: NextDeliveryDate["weekday"] =
    targetWeekday === 4
      ? "Thursday"
      : targetWeekday === 6
        ? "Saturday"
        : "Monday";

  return { date, weekday: weekdayName };
}

export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Start/end instants for a Lagos calendar day (WAT, UTC+1, no DST). */
export function lagosDayRange(
  dateKey: string,
): { start: Date; end: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const start = new Date(`${dateKey}T00:00:00+01:00`);
  if (Number.isNaN(start.getTime())) return null;
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export function formatDeliveryDate(date: Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}
