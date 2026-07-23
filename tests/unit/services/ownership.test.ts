import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db/prisma";
import * as categoryService from "@/server/services/category.service";
import * as transactionService from "@/server/services/transaction.service";

const describeWithDatabase = process.env.TEST_NEXT_DATABASE_URL
  ? describe
  : describe.skip;

describeWithDatabase("service ownership boundaries", () => {
  let firstUserId = "";
  let secondUserId = "";
  let firstCategoryId = "";
  let secondCategoryId = "";
  let firstTransactionId = "";
  let secondTransactionId = "";

  beforeEach(async () => {
    const stamp = `${Date.now()}-${crypto.randomUUID()}`;
    const [firstUser, secondUser] = await Promise.all([
      prisma.user.create({ data: { email: `owner-a-${stamp}@example.test` } }),
      prisma.user.create({ data: { email: `owner-b-${stamp}@example.test` } }),
    ]);
    firstUserId = firstUser.id;
    secondUserId = secondUser.id;
    const [firstCategory, secondCategory] = await Promise.all([
      categoryService.create(firstUserId, {
        name: "餐飲",
        type: "EXPENSE",
        icon: "utensils",
        color: "ROSE",
        sortOrder: 0,
      }),
      categoryService.create(secondUserId, {
        name: "交通",
        type: "EXPENSE",
        icon: "bus",
        color: "BLUE",
        sortOrder: 0,
      }),
    ]);
    firstCategoryId = firstCategory.id;
    secondCategoryId = secondCategory.id;
    const occurredAt = new Date("2026-07-15T04:00:00.000Z");
    const [firstTransaction, secondTransaction] = await Promise.all([
      transactionService.create(firstUserId, {
        type: "EXPENSE",
        categoryId: firstCategoryId,
        amountMinor: 10_000,
        occurredAt,
        source: "MANUAL",
      }),
      transactionService.create(secondUserId, {
        type: "EXPENSE",
        categoryId: secondCategoryId,
        amountMinor: 20_000,
        occurredAt,
        source: "MANUAL",
      }),
    ]);
    firstTransactionId = firstTransaction.id;
    secondTransactionId = secondTransaction.id;
  });

  afterEach(async () => {
    await prisma.user.deleteMany({
      where: { id: { in: [firstUserId, secondUserId] } },
    });
  });

  it("transaction list excludes another user's rows", async () => {
    const page = await transactionService.list(firstUserId, {
      month: "2026-07",
      limit: 20,
    });
    expect(page.items.map(({ id }) => id)).toEqual([firstTransactionId]);
  });

  it("transaction getById cannot read another user's row", async () => {
    expect(
      await transactionService.getById(firstUserId, secondTransactionId),
    ).toBeNull();
  });

  it("transaction create cannot use another user's category", async () => {
    await expect(
      transactionService.create(firstUserId, {
        type: "EXPENSE",
        categoryId: secondCategoryId,
        amountMinor: 1_000,
        occurredAt: new Date("2026-07-16T04:00:00.000Z"),
        source: "MANUAL",
      }),
    ).rejects.toThrow("CATEGORY_NOT_FOUND");
  });

  it("transaction update cannot mutate another user's row", async () => {
    await expect(
      transactionService.update(firstUserId, {
        id: secondTransactionId,
        amountMinor: 30_000,
      }),
    ).rejects.toThrow("TRANSACTION_NOT_FOUND");
  });

  it("transaction remove cannot delete another user's row", async () => {
    await expect(
      transactionService.remove(firstUserId, secondTransactionId),
    ).rejects.toThrow("TRANSACTION_NOT_FOUND");
    expect(
      await transactionService.getById(secondUserId, secondTransactionId),
    ).not.toBeNull();
  });

  it("category listActive excludes another user's categories", async () => {
    const rows = await categoryService.listActive(firstUserId);
    expect(rows.map(({ id }) => id)).toEqual([firstCategoryId]);
  });

  it("category listAll excludes another user's categories", async () => {
    const rows = await categoryService.listAll(firstUserId);
    expect(rows.map(({ id }) => id)).toEqual([firstCategoryId]);
  });

  it("category create always assigns the authenticated owner", async () => {
    const created = await categoryService.create(firstUserId, {
      name: "購物",
      type: "EXPENSE",
      icon: "shopping-bag",
      color: "AMBER",
      sortOrder: 1,
    });
    expect(created.userId).toBe(firstUserId);
    expect(
      (await categoryService.listAll(secondUserId)).some(
        ({ id }) => id === created.id,
      ),
    ).toBe(false);
  });

  it("category update cannot mutate another user's category", async () => {
    await expect(
      categoryService.update(firstUserId, {
        id: secondCategoryId,
        name: "不應成功",
      }),
    ).rejects.toThrow("CATEGORY_NOT_FOUND");
  });

  it("category reorder rejects another user's category", async () => {
    await expect(
      categoryService.reorder(firstUserId, {
        items: [{ id: secondCategoryId, sortOrder: 0 }],
      }),
    ).rejects.toThrow("CATEGORY_NOT_FOUND");
  });

  it("category archive cannot mutate another user's category", async () => {
    await expect(
      categoryService.archive(firstUserId, secondCategoryId),
    ).rejects.toThrow("CATEGORY_NOT_FOUND");
    const rows = await categoryService.listActive(secondUserId);
    expect(rows.some(({ id }) => id === secondCategoryId)).toBe(true);
  });
});
