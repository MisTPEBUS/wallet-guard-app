import type { Prisma } from "@/generated/prisma/client";
import type { UpsertBudgetInput } from "@/lib/validation/budget.schema";
import { getMonthRange } from "@/lib/utils/date";
import { prisma } from "@/server/db/prisma";
import type {
  BudgetAlert,
  BudgetState,
  BudgetStatus,
} from "@/types/budget";

export type { BudgetAlert, BudgetState, BudgetStatus } from "@/types/budget";

const budgetCategory = {
  select: {
    id: true,
    name: true,
    icon: true,
    color: true,
  },
} satisfies Prisma.CategoryDefaultArgs;

function stateFor(
  usedMinor: number,
  amountMinor: number,
  alertRatio: number,
): BudgetState {
  if (usedMinor >= amountMinor) return "EXCEEDED";
  if (usedMinor >= amountMinor * alertRatio) return "WARNING";
  return "SAFE";
}

const stateRank: Record<BudgetState, number> = {
  SAFE: 0,
  WARNING: 1,
  EXCEEDED: 2,
};

export async function upsert(userId: string, input: UpsertBudgetInput) {
  const { start } = getMonthRange(input.period);
  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: {
        id: input.categoryId,
        userId,
        type: "EXPENSE",
        isArchived: false,
      },
      select: { id: true },
    });
    if (!category) throw new Error("CATEGORY_NOT_FOUND");
  }

  const existing = input.id
    ? await prisma.budget.findFirst({
        where: { id: input.id, userId },
        select: { id: true, categoryId: true, periodStart: true },
      })
    : await prisma.budget.findFirst({
        where: {
          userId,
          periodStart: start,
          categoryId: input.categoryId,
        },
        select: { id: true, categoryId: true, periodStart: true },
      });

  if (
    existing &&
    (existing.categoryId !== input.categoryId ||
      existing.periodStart.getTime() !== start.getTime())
  ) {
    throw new Error("BUDGET_SCOPE_MISMATCH");
  }

  if (existing) {
    return prisma.budget.update({
      where: { id: existing.id, userId },
      data: {
        amountMinor: input.amountMinor,
        alertRatio: input.alertRatio,
      },
      include: { category: budgetCategory },
    });
  }

  try {
    return await prisma.budget.create({
      data: {
        userId,
        categoryId: input.categoryId,
        periodStart: start,
        amountMinor: input.amountMinor,
        alertRatio: input.alertRatio,
      },
      include: { category: budgetCategory },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw new Error("BUDGET_SCOPE_EXISTS");
    }
    throw error;
  }
}

export async function remove(userId: string, id: string): Promise<void> {
  const budget = await prisma.budget.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!budget) throw new Error("BUDGET_NOT_FOUND");

  await prisma.budget.delete({ where: { id, userId } });
}

export async function getBudgetStatuses(
  userId: string,
  period: string,
): Promise<BudgetStatus[]> {
  const { start, end } = getMonthRange(period);
  const [budgets, spending] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, periodStart: start },
      include: { category: budgetCategory },
      orderBy: [{ categoryId: "asc" }, { createdAt: "asc" }],
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "EXPENSE",
        occurredAt: { gte: start, lt: end },
      },
      _sum: { amountMinor: true },
    }),
  ]);
  const byCategory = new Map(
    spending.map((row) => [row.categoryId, row._sum.amountMinor ?? 0]),
  );
  const totalUsed = spending.reduce(
    (sum, row) => sum + (row._sum.amountMinor ?? 0),
    0,
  );

  return budgets.map((budget) => {
    const usedMinor =
      budget.categoryId === null
        ? totalUsed
        : (byCategory.get(budget.categoryId) ?? 0);
    const usageRatio = usedMinor / budget.amountMinor;
    return {
      id: budget.id,
      categoryId: budget.categoryId,
      category: budget.category,
      periodStart: budget.periodStart,
      amountMinor: budget.amountMinor,
      usedMinor,
      usageRatio,
      alertRatio: budget.alertRatio,
      state: stateFor(
        usedMinor,
        budget.amountMinor,
        budget.alertRatio,
      ),
    };
  });
}

export async function getThresholdCrossings(
  userId: string,
  period: string,
  previous: ReadonlyArray<Pick<BudgetStatus, "id" | "state">>,
): Promise<BudgetAlert[]> {
  const previousById = new Map(previous.map((status) => [status.id, status.state]));
  const current = await getBudgetStatuses(userId, period);

  return current.flatMap((status) => {
    const oldState = previousById.get(status.id) ?? "SAFE";
    if (
      status.state === "SAFE" ||
      stateRank[status.state] <= stateRank[oldState]
    ) {
      return [];
    }
    return [
      {
        budgetId: status.id,
        label: status.category?.name ?? "總預算",
        state: status.state,
        usageRatio: status.usageRatio,
      },
    ];
  });
}
