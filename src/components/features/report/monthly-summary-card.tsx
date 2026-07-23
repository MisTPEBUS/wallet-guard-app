import { formatMoney } from "@/lib/utils/money";
import type { MonthlySummary } from "@/types/report";

import { ReportCard } from "./report-card";
import { ReportEmptyState } from "./report-empty-state";

export function MonthlySummaryCard({
  summary,
}: {
  summary: MonthlySummary;
}) {
  const hasData = summary.incomeMinor > 0 || summary.expenseMinor > 0;
  const balance =
    summary.balanceMinor < 0
      ? `−${formatMoney(Math.abs(summary.balanceMinor))}`
      : formatMoney(summary.balanceMinor);

  return (
    <ReportCard
      title="當月收支概況"
      description={`${summary.period.replace("-", " 年 ")} 月`}
    >
      {hasData ? (
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted-foreground">收入</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-income">
              +{formatMoney(summary.incomeMinor)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">支出</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-expense">
              −{formatMoney(summary.expenseMinor)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">結餘</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">
              {balance}
            </dd>
          </div>
        </dl>
      ) : (
        <ReportEmptyState period={summary.period} />
      )}
    </ReportCard>
  );
}
