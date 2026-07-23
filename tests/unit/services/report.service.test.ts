import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db/prisma";
import * as reportService from "@/server/services/report.service";

const describeWithDatabase = process.env.TEST_DATABASE_URL
  ? describe
  : describe.skip;

describeWithDatabase("report service", () => {
  let firstUserId = "";
  let secondUserId = "";
  let foodCategoryId = "";
  let transitCategoryId = "";
  let incomeCategoryId = "";
  let otherCategoryId = "";

  beforeEach(async () => {
    const stamp = `${Date.now()}-${crypto.randomUUID()}`;
    const [firstUser, secondUser] = await Promise.all([
      prisma.user.create({ data: { email: `report-a-${stamp}@example.test` } }),
      prisma.user.create({ data: { email: `report-b-${stamp}@example.test` } }),
    ]);
    firstUserId = firstUser.id;
    secondUserId = secondUser.id;

    const [food, transit, income, other] = await Promise.all([
      prisma.category.create({
        data: {
          userId: firstUserId,
          name: "餐飲",
          type: "EXPENSE",
          color: "ROSE",
        },
      }),
      prisma.category.create({
        data: {
          userId: firstUserId,
          name: "交通",
          type: "EXPENSE",
          color: "BLUE",
        },
      }),
      prisma.category.create({
        data: {
          userId: firstUserId,
          name: "薪資",
          type: "INCOME",
          color: "TEAL",
        },
      }),
      prisma.category.create({
        data: {
          userId: secondUserId,
          name: "其他使用者支出",
          type: "EXPENSE",
          color: "SLATE",
        },
      }),
    ]);
    foodCategoryId = food.id;
    transitCategoryId = transit.id;
    incomeCategoryId = income.id;
    otherCategoryId = other.id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({
      where: { id: { in: [firstUserId, secondUserId] } },
    });
  });

  it("getMonthlySummary aggregates only the owner's income and expense", async () => {
    await Promise.all([
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: incomeCategoryId,
          type: "INCOME",
          amountMinor: 100_000,
          occurredAt: new Date("2026-07-10T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: foodCategoryId,
          type: "EXPENSE",
          amountMinor: 40_000,
          occurredAt: new Date("2026-07-11T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: secondUserId,
          categoryId: otherCategoryId,
          type: "EXPENSE",
          amountMinor: 900_000,
          occurredAt: new Date("2026-07-11T04:00:00.000Z"),
        },
      }),
    ]);

    await expect(
      reportService.getMonthlySummary(firstUserId, "2026-07"),
    ).resolves.toEqual({
      period: "2026-07",
      incomeMinor: 100_000,
      expenseMinor: 40_000,
      balanceMinor: 60_000,
    });
  });

  it("getCategoryBreakdown returns owner categories ordered by spending", async () => {
    await Promise.all([
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: foodCategoryId,
          type: "EXPENSE",
          amountMinor: 30_000,
          occurredAt: new Date("2026-07-12T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: firstUserId,
          categoryId: transitCategoryId,
          type: "EXPENSE",
          amountMinor: 10_000,
          occurredAt: new Date("2026-07-13T04:00:00.000Z"),
        },
      }),
      prisma.transaction.create({
        data: {
          userId: secondUserId,
          categoryId: otherCategoryId,
          type: "EXPENSE",
          amountMinor: 90_000,
          occurredAt: new Date("2026-07-13T04:00:00.000Z"),
        },
      }),
    ]);

    const result = await reportService.getCategoryBreakdown(
      firstUserId,
      "2026-07",
    );

    expect(
      result.map(({ name, amountMinor }) => ({ name, amountMinor })),
    ).toEqual([
      { name: "餐飲", amountMinor: 30_000 },
      { name: "交通", amountMinor: 10_000 },
    ]);
  });

  it("getTrend zero-fills calendar months ending at the requested period", async () => {
    await prisma.transaction.create({
      data: {
        userId: firstUserId,
        categoryId: incomeCategoryId,
        type: "INCOME",
        amountMinor: 80_000,
        occurredAt: new Date("2026-06-15T04:00:00.000Z"),
      },
    });

    await expect(
      reportService.getTrend(firstUserId, 3, "2026-07"),
    ).resolves.toEqual([
      { period: "2026-05", incomeMinor: 0, expenseMinor: 0 },
      { period: "2026-06", incomeMinor: 80_000, expenseMinor: 0 },
      { period: "2026-07", incomeMinor: 0, expenseMinor: 0 },
    ]);
  });
});
