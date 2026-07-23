import { describe, expect, it } from "vitest";

import { upsertBudgetSchema } from "@/lib/validation/budget.schema";

const validBudget = {
  categoryId: null,
  period: "2026-07",
  amountMinor: 100_000,
};

describe("upsertBudgetSchema", () => {
  it("defaults alertRatio to 0.8", () => {
    const result = upsertBudgetSchema.safeParse(validBudget);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.alertRatio).toBe(0.8);
  });

  it.each([0.49, 0.96])("rejects alertRatio %s", (alertRatio) => {
    expect(
      upsertBudgetSchema.safeParse({ ...validBudget, alertRatio }).success,
    ).toBe(false);
  });

  it.each([0.5, 0.8, 0.95])("accepts alertRatio %s", (alertRatio) => {
    expect(
      upsertBudgetSchema.safeParse({ ...validBudget, alertRatio }).success,
    ).toBe(true);
  });

  it("requires a positive integer amount in minor units", () => {
    for (const amountMinor of [-1, 0, 100.5]) {
      expect(
        upsertBudgetSchema.safeParse({ ...validBudget, amountMinor }).success,
      ).toBe(false);
    }
  });
});
