"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMoney } from "@/lib/utils/money";
import type { CategoryBreakdownItem } from "@/types/report";

import { ReportCard } from "./report-card";
import { ReportEmptyState } from "./report-empty-state";

interface CategoryComparisonChartProps {
  current: CategoryBreakdownItem[];
  previous: CategoryBreakdownItem[];
  currentPeriod: string;
  previousPeriod: string;
}

interface ComparisonRow {
  categoryId: string;
  name: string;
  currentMinor: number;
  previousMinor: number;
}

function comparisonRows(
  current: CategoryBreakdownItem[],
  previous: CategoryBreakdownItem[],
): ComparisonRow[] {
  const rows = new Map<string, ComparisonRow>();

  for (const item of previous) {
    rows.set(item.categoryId, {
      categoryId: item.categoryId,
      name: item.name,
      currentMinor: 0,
      previousMinor: item.amountMinor,
    });
  }
  for (const item of current) {
    const existing = rows.get(item.categoryId);
    rows.set(item.categoryId, {
      categoryId: item.categoryId,
      name: item.name,
      currentMinor: item.amountMinor,
      previousMinor: existing?.previousMinor ?? 0,
    });
  }

  return Array.from(rows.values()).sort(
    (left, right) =>
      Math.max(right.currentMinor, right.previousMinor) -
      Math.max(left.currentMinor, left.previousMinor),
  );
}

function truncateCategory(value: string): string {
  return value.length > 6 ? `${value.slice(0, 6)}…` : value;
}

export function CategoryComparisonChart({
  current,
  previous,
  currentPeriod,
  previousPeriod,
}: CategoryComparisonChartProps) {
  const data = comparisonRows(current, previous);
  const summary = data
    .map(
      (item) =>
        `${item.name}：本月 ${formatMoney(item.currentMinor)}、上月 ${formatMoney(item.previousMinor)}`,
    )
    .join("；");

  return (
    <ReportCard
      title="分類月度比較"
      description={`${currentPeriod} 與 ${previousPeriod}`}
    >
      {data.length === 0 ? (
        <ReportEmptyState period={currentPeriod} />
      ) : (
        <div>
          <p className="sr-only">分類月度比較摘要：{summary}</p>
          <div className="mb-4 flex flex-wrap gap-4 text-sm">
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-sm bg-chart-1"
              />
              本月
            </span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-sm bg-chart-2"
              />
              上月
            </span>
          </div>
          <div
            className="h-80 w-full"
            role="img"
            aria-label="本月與上月支出分類橫向長條圖"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 0, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  horizontal={false}
                  stroke="var(--color-border-subtle)"
                />
                <XAxis
                  type="number"
                  tickFormatter={(value: number) => formatMoney(value)}
                  tick={{
                    fill: "var(--color-muted-foreground)",
                    fontSize: 12,
                    className: "tabular-nums",
                  }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={76}
                  tickFormatter={truncateCategory}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMoney(Number(value)),
                    name === "currentMinor" ? "本月" : "上月",
                  ]}
                  wrapperStyle={{ fontVariantNumeric: "tabular-nums" }}
                  cursor={{ fill: "var(--color-accent)" }}
                  contentStyle={{
                    backgroundColor: "var(--color-popover)",
                    borderColor: "var(--color-border)",
                    borderRadius: "var(--radius-lg)",
                    color: "var(--color-popover-foreground)",
                  }}
                />
                <Bar
                  dataKey="currentMinor"
                  name="currentMinor"
                  fill="var(--color-chart-1)"
                  radius={[0, 4, 4, 0]}
                />
                <Bar
                  dataKey="previousMinor"
                  name="previousMinor"
                  fill="var(--color-chart-2)"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </ReportCard>
  );
}
