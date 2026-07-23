import type { CategoryColor } from "@/generated/prisma/browser";

export interface MonthlySummary {
  period: string;
  incomeMinor: number;
  expenseMinor: number;
  balanceMinor: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: CategoryColor;
  amountMinor: number;
}

export interface TrendPoint {
  period: string;
  incomeMinor: number;
  expenseMinor: number;
}
