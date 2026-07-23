import { describe, expect, it } from "vitest";

import {
  currentPeriod,
  getMonthRange,
  periodsEndingAt,
  shiftPeriod,
} from "@/lib/utils/date";

describe("date", () => {
  it("returns Taipei calendar month boundaries represented in UTC", () => {
    const { start, end } = getMonthRange("2026-07");

    expect(start.toISOString()).toBe("2026-06-30T16:00:00.000Z");
    expect(end.toISOString()).toBe("2026-07-31T16:00:00.000Z");
  });

  it("handles a year boundary", () => {
    expect(getMonthRange("2027-01").start.toISOString()).toBe(
      "2026-12-31T16:00:00.000Z",
    );
  });

  it("derives the current period in Asia/Taipei", () => {
    expect(currentPeriod(new Date("2026-06-30T16:00:00.000Z"))).toBe(
      "2026-07",
    );
  });

  it("shifts periods across year boundaries without using local time", () => {
    expect(shiftPeriod("2026-01", -1)).toBe("2025-12");
    expect(shiftPeriod("2026-12", 1)).toBe("2027-01");
    expect(periodsEndingAt("2026-02", 3)).toEqual([
      "2025-12",
      "2026-01",
      "2026-02",
    ]);
  });
});
