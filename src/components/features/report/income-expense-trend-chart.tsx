"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMoney } from "@/lib/utils/money";
import type { TrendPoint } from "@/types/report";

import { ReportCard } from "./report-card";
import { ReportEmptyState } from "./report-empty-state";

interface IncomeExpenseTrendChartProps {
  data: TrendPoint[];
  period: string;
}

export function IncomeExpenseTrendChart({
  data,
  period,
}: IncomeExpenseTrendChartProps) {
  const hasData = data.some(
    (point) => point.incomeMinor > 0 || point.expenseMinor > 0,
  );
  const summary = data
    .map(
      (point) =>
        `${point.period} 收入 ${formatMoney(point.incomeMinor)}、支出 ${formatMoney(point.expenseMinor)}`,
    )
    .join("；");

  return (
    <ReportCard title="近 6 月收支趨勢" description={`截至 ${period}`}>
      {!hasData ? (
        <ReportEmptyState period={period} />
      ) : (
        <div>
          <p className="sr-only">近六個月收支摘要：{summary}</p>
          <div className="mb-4 flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-0.5 w-5 bg-chart-1"
              />
              收入
            </span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-0.5 w-5 bg-chart-3"
              />
              支出
            </span>
          </div>
          <div
            className="h-72 w-full"
            role="img"
            aria-label="近六個月收入與支出雙線圖"
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--color-border-subtle)"
                />
                <XAxis
                  dataKey="period"
                  tickFormatter={(value: string) => value.slice(5)}
                  tick={{
                    fill: "var(--color-muted-foreground)",
                    fontSize: 12,
                    className: "tabular-nums",
                  }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  width={76}
                  tickFormatter={(value: number) => formatMoney(value)}
                  tick={{
                    fill: "var(--color-muted-foreground)",
                    fontSize: 12,
                    className: "tabular-nums",
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMoney(Number(value)),
                    name === "incomeMinor" ? "收入" : "支出",
                  ]}
                  labelFormatter={(label) => `${String(label)} 月`}
                  wrapperStyle={{ fontVariantNumeric: "tabular-nums" }}
                  contentStyle={{
                    backgroundColor: "var(--color-popover)",
                    borderColor: "var(--color-border)",
                    borderRadius: "var(--radius-lg)",
                    color: "var(--color-popover-foreground)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="incomeMinor"
                  name="incomeMinor"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "var(--color-chart-1)" }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="expenseMinor"
                  name="expenseMinor"
                  stroke="var(--color-chart-3)"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "var(--color-chart-3)" }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ReportCard>
  );
}
