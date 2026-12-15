import { describe, expect, it } from "vitest";
import {
  formatDeliveryDate,
  getNextDeliveryDate,
  toDateKey,
} from "@/lib/lagos-delivery";

describe("FR-011 owner Lagos delivery cutoffs", () => {
  it("FR-011 sends Monday orders to Thursday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-14T15:00:00.000Z"));
    expect(next.weekday).toBe("Thursday");
    expect(toDateKey(next.date)).toBe("2026-12-17");
  });

  it("FR-011 sends Wednesday before 12:00 Lagos to Thursday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-16T10:59:00.000Z"));
    expect(next.weekday).toBe("Thursday");
    expect(toDateKey(next.date)).toBe("2026-12-17");
  });

  it("FR-011 sends Wednesday at 12:00 Lagos to Saturday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-16T11:00:00.000Z"));
    expect(next.weekday).toBe("Saturday");
    expect(toDateKey(next.date)).toBe("2026-12-19");
  });

  it("FR-011 sends Friday before 12:00 Lagos to Saturday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-18T10:59:00.000Z"));
    expect(next.weekday).toBe("Saturday");
    expect(toDateKey(next.date)).toBe("2026-12-19");
  });

  it("FR-011 sends Friday at 12:00 Lagos to Monday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-18T11:00:00.000Z"));
    expect(next.weekday).toBe("Monday");
    expect(toDateKey(next.date)).toBe("2026-12-21");
  });

  it("FR-011 sends Sunday orders to Monday", () => {
    const next = getNextDeliveryDate(new Date("2026-12-20T12:00:00.000Z"));
    expect(next.weekday).toBe("Monday");
    expect(toDateKey(next.date)).toBe("2026-12-21");
  });

  it("FR-011 formats the Lagos delivery date for display", () => {
    const next = getNextDeliveryDate(new Date("2026-12-16T11:00:00.000Z"));
    expect(formatDeliveryDate(next.date)).toContain("Saturday");
    expect(formatDeliveryDate(next.date)).toContain("19 Dec 2026");
  });
});
