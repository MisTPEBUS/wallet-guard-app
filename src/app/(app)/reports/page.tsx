import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";

import { CategoryComparisonChart } from "@/components/features/report/category-comparison-chart";
import { CategoryPieChart } from "@/components/features/report/category-pie-chart";
import { IncomeExpenseTrendChart } from "@/components/features/report/income-expense-trend-chart";
import { MonthlySummaryCard } from "@/components/features/report/monthly-summary-card";
import { ReportExportButton } from "@/components/features/report/report-export-button";
import { ReportMonthSelector } from "@/components/features/report/report-month-selector";
import {
  currentPeriod,
  periodsEndingAt,
  shiftPeriod,
} from "@/lib/utils/date";
import { periodSchema } from "@/lib/validation/budget.schema";
import { auth } from "@/server/auth/auth";
import * as reportService from "@/server/services/report.service";

const TREND_MONTHS = 6;

function loadCachedReports(userId: string, period: string) {
  const previousPeriod = shiftPeriod(period, -1);
  const trendPeriods = periodsEndingAt(period, TREND_MONTHS);
  const taggedPeriods = Array.from(
    new Set([period, previousPeriod, ...trendPeriods]),
  );

  return unstable_cache(
    async () => {
      const [summary, breakdown, previousBreakdown, trend] =
        await Promise.all([
          reportService.getMonthlySummary(userId, period),
          reportService.getCategoryBreakdown(userId, period),
          reportService.getCategoryBreakdown(userId, previousPeriod),
          reportService.getTrend(userId, TREND_MONTHS, period),
        ]);

      return {
        summary,
        breakdown,
        previousBreakdown,
        trend,
        previousPeriod,
      };
    },
    ["reports", userId, period],
    {
      tags: [
        `reports:${userId}`,
        ...taggedPeriods.map(
          (taggedPeriod) => `reports:${userId}:${taggedPeriod}`,
        ),
      ],
    },
  )();
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string | string[] }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const { month } = await searchParams;
  const parsedPeriod = periodSchema.safeParse(month);
  const period = parsedPeriod.success ? parsedPeriod.data : currentPeriod();
  const {
    summary,
    breakdown,
    previousBreakdown,
    trend,
    previousPeriod,
  } = await loadCachedReports(session.user.id, period);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">分析報表</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            檢視收支趨勢與支出分類，掌握每個月的變化。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <ReportMonthSelector period={period} />
          <ReportExportButton period={period} />
        </div>
      </header>

      <MonthlySummaryCard summary={summary} />

      <div className="grid gap-5 xl:grid-cols-2">
        <CategoryPieChart data={breakdown} period={period} />
        <CategoryComparisonChart
          current={breakdown}
          previous={previousBreakdown}
          currentPeriod={period}
          previousPeriod={previousPeriod}
        />
      </div>

      <IncomeExpenseTrendChart data={trend} period={period} />
    </main>
  );
}
