import { describe, expect, it } from "vitest";

import { formatMoney, toMajor, toMinor } from "@/lib/utils/money";

describe("money", () => {
  it.each([
    [120, 12000],
    [120.5, 12050],
    [0.01, 1],
    [1999.99, 199999],
  ])("toMinor(%s) => %s", (input, expected) => {
    expect(toMinor(input)).toBe(expected);
  });

  it("keeps supported values stable across conversion", () => {
    for (const value of [0.1, 0.2, 1.15, 99.99, 12345.67]) {
      expect(toMajor(toMinor(value))).toBe(value);
    }
  });

  it("rejects values outside the database integer range", () => {
    expect(() => toMinor(30_000_000)).toThrow();
  });

  it("formats TWD without decimal places", () => {
    expect(formatMoney(12000)).toBe("NT$120");
  });
});
