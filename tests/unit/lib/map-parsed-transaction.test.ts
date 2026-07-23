import { describe, expect, it } from "vitest";

import {
  mapParsedTransaction,
  resolveCategoryId,
  type MappableCategory,
} from "@/lib/ai/map-parsed-transaction";

const categories: MappableCategory[] = [
  {
    id: "cm12345678901234567890123",
    name: "餐飲",
    type: "EXPENSE",
  },
  {
    id: "cm12345678901234567890124",
    name: "薪資",
    type: "INCOME",
  },
  {
    id: "cm12345678901234567890125",
    name: "其他",
    type: "EXPENSE",
  },
  {
    id: "cm12345678901234567890126",
    name: "其他",
    type: "INCOME",
  },
];

describe("mapParsedTransaction", () => {
  it("maps categoryName to the category id with matching ownership input and type", () => {
    const mapped = mapParsedTransaction(
      {
        type: "EXPENSE",
        amountMinor: 12_000,
        categoryName: "餐飲",
        occurredAt: "2026-07-24",
        note: "午餐",
        confidence: 0.92,
      },
      categories,
      {
        source: "AI_TEXT",
        rawInput: "午餐 120",
      },
    );

    expect(mapped).toEqual({
      type: "EXPENSE",
      categoryId: "cm12345678901234567890123",
      amountMinor: 12_000,
      occurredAt: new Date("2026-07-23T16:00:00.000Z"),
      note: "午餐",
      source: "AI_TEXT",
      rawInput: "午餐 120",
      aiConfidence: 0.92,
    });
  });

  it("does not cross transaction types when names are duplicated", () => {
    expect(resolveCategoryId("其他", "EXPENSE", categories)).toBe(
      "cm12345678901234567890125",
    );
    expect(resolveCategoryId("其他", "INCOME", categories)).toBe(
      "cm12345678901234567890126",
    );
  });

  it("rejects a category name outside the authenticated category input", () => {
    expect(() =>
      mapParsedTransaction(
        {
          type: "EXPENSE",
          amountMinor: 5_500,
          categoryName: "模型自創分類",
          occurredAt: "2026-07-24",
          confidence: 0.4,
        },
        categories,
        { source: "AI_TEXT" },
      ),
    ).toThrow("CATEGORY_NOT_FOUND");
  });
});
