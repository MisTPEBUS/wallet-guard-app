import { describe, expect, it } from "vitest";

import {
  createTransactionSchema,
  transactionFilterSchema,
  updateTransactionSchema,
} from "@/lib/validation/transaction.schema";

const validTransaction = {
  type: "EXPENSE",
  categoryId: "cm12345678901234567890123",
  amountMinor: 12_050,
  occurredAt: "2026-07-22T00:00:00.000Z",
};

describe("transaction schemas", () => {
  it("rejects zero, negative, fractional, and excessive minor amounts", () => {
    for (const amountMinor of [-1, 0, 120.5, 2_000_000_001]) {
      expect(
        createTransactionSchema.safeParse({
          ...validTransaction,
          amountMinor,
        }).success,
      ).toBe(false);
    }
  });

  it("coerces an ISO date into Date", () => {
    const result = createTransactionSchema.safeParse(validTransaction);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.occurredAt).toBeInstanceOf(Date);
    }
  });

  it("accepts a partial update only when an id is present", () => {
    expect(
      updateTransactionSchema.safeParse({
        id: "cm12345678901234567890124",
        amountMinor: 12_100,
      }).success,
    ).toBe(true);
    expect(updateTransactionSchema.safeParse({ amountMinor: 12_100 }).success).toBe(
      false,
    );
  });

  it("validates the composite cursor contract", () => {
    const result = transactionFilterSchema.safeParse({
      month: "2026-07",
      cursor: {
        occurredAt: "2026-07-20T00:00:00.000Z",
        id: "cm12345678901234567890125",
      },
    });
    expect(result.success).toBe(true);
  });
});
