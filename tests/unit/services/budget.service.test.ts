import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db/prisma";
import * as budgetService from "@/server/services/budget.service";
import { getMonthRange } from "@/lib/utils/date";

const describeWithDatabase = process.env.TEST_DATABASE_URL
  ? describe
  : describe.skip;

describeWithDatabase("budget service", () => {
  let firstUserId = "";
  let secondUserId = "";
  let expenseCategoryId = "";
  let secondExpenseCategoryId = "";
  let incomeCategoryId = "";

  beforeEach(async () => {
    const stamp = `${Date.now()}-${crypto.randomUUID()}`;
    const [firstUser, secondUser] = await Promise.all([
      prisma.user.create({ data: { email: `budget-a-${stamp}@example.test` } }),
      prisma.user.create({ data: { email: `budget-b-${stamp}@example.test` } }),
    ]);
    firstUserId = firstUser.id;
    secondUserId = secondUser.id;
    const [expense, secondExpense, income] = await Promise.all([
      prisma.category.create({
        data: {
          userId: firstUserId,
          name: "餐飲",
          type: "EXPENSE",
        },
      }),
      prisma.category.create({
        data: {
          userId: secondUserId,
          name: "交通",
          type: "EXPENSE",
        },
      }),
      prisma.category.create({
        data: {
          userId: firstUserId,
          name: "薪資",
          type: "INCOME",
        },
      }),
    ]);
    expenseCategoryId = expense.id;
    secondExpenseCategoryId = secondExpense.id;
    incomeCategoryId = income.id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({
      where: { id: { in: [firstUserId, secondUserId] } },
    });
  });

  it("upsert assigns the supplied owner and rejects another user's category", async () => {
    const budget = await budgetService.upsert(firstUserId, {
      categoryId: expenseCategoryId,
      period: "2026-07",
      amountMinor: 100_000,
      alertRatio: 0.8,
    });
    expect(budget.userId).toBe(firstUserId);

    await expect(
      budgetService.upsert(firstUserId, {
        categoryId: secondExpenseCategoryId,
        period: "2026-07",
        amountMinor: 100_000,
        alertRatio: 0.8,
      }),
    ).rejects.toThrow("CATEGORY_NOT_FOUND");
  });

  it("remove cannot delete another user's budget", async () => {
    const otherBudget = await budgetService.upsert(secondUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 100_000,
      alertRatio: 0.8,
    });
    await expect(
      budgetService.remove(firstUserId, otherBudget.id),
    ).rejects.toThrow("BUDGET_NOT_FOUND");
    expect(
      (await budgetService.getBudgetStatuses(secondUserId, "2026-07")).length,
    ).toBe(1);
  });

  it("getBudgetStatuses excludes other users and ignores income", async () => {
    await Promise.all([
      budgetService.upsert(firstUserId, {
        categoryId: null,
        period: "2026-07",
        amountMinor: 100_000,
        alertRatio: 0.8,
      }),
      budgetService.upsert(secondUserId, {
        categoryId: null,
        period: "2026-07",
        amountMinor: 100_000,
        alertRatio: 0.8,
      }),
    ]);
    await Promise.all([
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: expenseCategoryId,
          type: "EXPENSE",
          amountMinor: 20_000,
          occurredAt: new Date("2026-07-15T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: incomeCategoryId,
          type: "INCOME",
          amountMinor: 90_000,
          occurredAt: new Date("2026-07-15T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: secondUserId,
          categoryId: secondExpenseCategoryId,
          type: "EXPENSE",
          amountMinor: 70_000,
          occurredAt: new Date("2026-07-15T04:00:00.000Z"),
        },
      }),
    ]);

    const [status] = await budgetService.getBudgetStatuses(
      firstUserId,
      "2026-07",
    );
    expect(status?.usedMinor).toBe(20_000);
    expect(status?.usageRatio).toBe(0.2);
  });

  it("uses Taipei natural-month boundaries and resets across months", async () => {
    await budgetService.upsert(firstUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 100_000,
      alertRatio: 0.8,
    });
    await Promise.all([
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: expenseCategoryId,
          type: "EXPENSE",
          amountMinor: 10_000,
          occurredAt: new Date("2026-07-31T15:59:59.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: expenseCategoryId,
          type: "EXPENSE",
          amountMinor: 30_000,
          occurredAt: new Date("2026-07-31T16:00:00.000Z"),
        },
      }),
    ]);

    const [july] = await budgetService.getBudgetStatuses(
      firstUserId,
      "2026-07",
    );
    expect(july?.usedMinor).toBe(10_000);
  });

  it("returns SAFE, WARNING, and EXCEEDED from the configured alertRatio", async () => {
    const budget = await budgetService.upsert(firstUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 20_000,
      alertRatio: 0.8,
    });
    await prisma.transaction.create({
      data: {
        userId: firstUserId,
        categoryId: expenseCategoryId,
        type: "EXPENSE",
        amountMinor: 8_000,
        occurredAt: new Date("2026-07-15T04:00:00.000Z"),
      },
    });
    expect(
      (await budgetService.getBudgetStatuses(firstUserId, "2026-07"))[0]
        ?.state,
    ).toBe("SAFE");

    await budgetService.upsert(firstUserId, {
      id: budget.id,
      categoryId: null,
      period: "2026-07",
      amountMinor: 10_000,
      alertRatio: 0.8,
    });
    expect(
      (await budgetService.getBudgetStatuses(firstUserId, "2026-07"))[0]
        ?.state,
    ).toBe("WARNING");

    await budgetService.upsert(firstUserId, {
      id: budget.id,
      categoryId: null,
      period: "2026-07",
      amountMinor: 8_000,
      alertRatio: 0.8,
    });
    expect(
      (await budgetService.getBudgetStatuses(firstUserId, "2026-07"))[0]
        ?.state,
    ).toBe("EXCEEDED");
  });

  it("getThresholdCrossings returns only this user's newly crossed budgets", async () => {
    await budgetService.upsert(firstUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 10_000,
      alertRatio: 0.8,
    });
    await budgetService.upsert(secondUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 1_000,
      alertRatio: 0.8,
    });
    const before = await budgetService.getBudgetStatuses(
      firstUserId,
      "2026-07",
    );
    await prisma.transaction.create({
      data: {
        userId: firstUserId,
        categoryId: expenseCategoryId,
        type: "EXPENSE",
        amountMinor: 8_000,
        occurredAt: new Date("2026-07-15T04:00:00.000Z"),
      },
    });

    const alerts = await budgetService.getThresholdCrossings(
      firstUserId,
      "2026-07",
      before,
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.state).toBe("WARNING");
  });

  it("partial unique indexes reject duplicate total and category scopes", async () => {
    const { start } = getMonthRange("2026-07");
    await budgetService.upsert(firstUserId, {
      categoryId: null,
      period: "2026-07",
      amountMinor: 10_000,
      alertRatio: 0.8,
    });
    await expect(
      prisma.budget.create({
        data: {
          userId: firstUserId,
          categoryId: null,
          periodStart: start,
          amountMinor: 20_000,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });

    await budgetService.upsert(firstUserId, {
      categoryId: expenseCategoryId,
      period: "2026-07",
      amountMinor: 10_000,
      alertRatio: 0.8,
    });
    await expect(
      prisma.budget.create({
        data: {
          userId: firstUserId,
          categoryId: expenseCategoryId,
          periodStart: start,
          amountMinor: 20_000,
        },
      }),
    ).rejects.toMatchObject({ code: "P2002" });
  });
});
