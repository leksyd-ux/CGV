import { describe, expect, it } from "vitest";
import { formatKoboAsNaira } from "@/lib/money";

describe("FR-026 money formatting in kobo", () => {
  it("FR-026 formats integer kobo as naira with two decimals", () => {
    expect(formatKoboAsNaira(450000)).toBe("₦4,500.00");
    expect(formatKoboAsNaira(855000)).toBe("₦8,550.00");
    expect(formatKoboAsNaira(0)).toBe("₦0.00");
  });

  it("FR-026 rejects non-integer kobo values", () => {
    expect(() => formatKoboAsNaira(4500.5)).toThrow(TypeError);
  });
});
