import { currentPeriod, getMonthRange, periodsEndingAt } from "@/lib/utils/date";
import { prisma } from "@/server/db/prisma";
import type {
  CategoryBreakdownItem,
  MonthlySummary,
  TrendPoint,
} from "@/types/report";

export async function getMonthlySummary(
  userId: string,
  period: string,
): Promise<MonthlySummary> {
  const { start, end } = getMonthRange(period);
  const totals = await prisma.transaction.groupBy({
    by: ["type"],
    where: {
      userId,
      occurredAt: { gte: start, lt: end },
    },
    _sum: { amountMinor: true },
  });
  const incomeMinor =
    totals.find(({ type }) => type === "INCOME")?._sum.amountMinor ?? 0;
  const expenseMinor =
    totals.find(({ type }) => type === "EXPENSE")?._sum.amountMinor ?? 0;

  return {
    period,
    incomeMinor,
    expenseMinor,
    balanceMinor: incomeMinor - expenseMinor,
  };
}

export async function getCategoryBreakdown(
  userId: string,
  period: string,
): Promise<CategoryBreakdownItem[]> {
  const { start, end } = getMonthRange(period);
  const totals = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      type: "EXPENSE",
      occurredAt: { gte: start, lt: end },
    },
    _sum: { amountMinor: true },
  });
  const categoryIds = totals.map(({ categoryId }) => categoryId);

  if (categoryIds.length === 0) {
    return [];
  }

  const categories = await prisma.category.findMany({
    where: {
      userId,
      id: { in: categoryIds },
    },
    select: {
      id: true,
      name: true,
      color: true,
    },
  });
  const categoriesById = new Map(
    categories.map((category) => [category.id, category]),
  );

  return totals
    .flatMap((total) => {
      const category = categoriesById.get(total.categoryId);
      if (!category) return [];

      return [
        {
          categoryId: category.id,
          name: category.name,
          color: category.color,
          amountMinor: total._sum.amountMinor ?? 0,
        },
      ];
    })
    .sort((left, right) => right.amountMinor - left.amountMinor);
}

export async function getTrend(
  userId: string,
  months: number,
  endPeriod = currentPeriod(),
): Promise<TrendPoint[]> {
  if (!Number.isInteger(months) || months < 1 || months > 24) {
    throw new RangeError("趨勢月份數必須介於 1 到 24");
  }

  const periods = periodsEndingAt(endPeriod, months);
  const summaries = await Promise.all(
    periods.map((period) => getMonthlySummary(userId, period)),
  );

  return summaries.map(({ period, incomeMinor, expenseMinor }) => ({
    period,
    incomeMinor,
    expenseMinor,
  }));
}
