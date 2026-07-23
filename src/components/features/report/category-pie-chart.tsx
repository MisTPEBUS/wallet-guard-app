"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { CATEGORY_COLOR_VAR } from "@/lib/utils/category-color";
import { formatMoney } from "@/lib/utils/money";
import type { CategoryBreakdownItem } from "@/types/report";

import { ReportCard } from "./report-card";
import { ReportEmptyState } from "./report-empty-state";

interface CategoryPieChartProps {
  data: CategoryBreakdownItem[];
  period: string;
}

export function CategoryPieChart({ data, period }: CategoryPieChartProps) {
  const leading = data.slice(0, 5);
  const otherAmount = data
    .slice(5)
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const other: CategoryBreakdownItem = {
    categoryId: "other",
    name: "其他",
    color: "SLATE",
    amountMinor: otherAmount,
  };
  const chartData: CategoryBreakdownItem[] =
    otherAmount > 0
      ? [...leading, other]
      : leading;
  const total = chartData.reduce(
    (sum, item) => sum + item.amountMinor,
    0,
  );
  const summary = chartData
    .map((item) => `${item.name} ${formatMoney(item.amountMinor)}`)
    .join("；");

  return (
    <ReportCard title="支出分類佔比" description={`${period} 前五大分類`}>
      {chartData.length === 0 ? (
        <ReportEmptyState period={period} />
      ) : (
        <div>
          <p className="sr-only">支出分類摘要：{summary}</p>
          <div className="h-64 w-full" role="img" aria-label="支出分類圓餅圖">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="amountMinor"
                  nameKey="name"
                  innerRadius="52%"
                  outerRadius="82%"
                  paddingAngle={2}
                  stroke="var(--color-card)"
                >
                  {chartData.map((item) => (
                    <Cell
                      key={item.categoryId}
                      fill={CATEGORY_COLOR_VAR[item.color]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatMoney(Number(value))}
                  wrapperStyle={{ fontVariantNumeric: "tabular-nums" }}
                  contentStyle={{
                    backgroundColor: "var(--color-popover)",
                    borderColor: "var(--color-border)",
                    borderRadius: "var(--radius-lg)",
                    color: "var(--color-popover-foreground)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {chartData.map((item) => (
              <li
                key={item.categoryId}
                className="flex min-w-0 items-center justify-between gap-3 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: CATEGORY_COLOR_VAR[item.color],
                    }}
                  />
                  <span className="truncate" title={item.name}>
                    {item.name}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {Math.round((item.amountMinor / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ReportCard>
  );
}
