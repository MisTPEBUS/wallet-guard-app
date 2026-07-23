import type { CategoryColor } from "@/generated/prisma/browser";

export type BudgetState = "SAFE" | "WARNING" | "EXCEEDED";

export interface BudgetStatus {
  id: string;
  categoryId: string | null;
  category: {
    id: string;
    name: string;
    icon: string;
    color: CategoryColor;
  } | null;
  periodStart: Date;
  amountMinor: number;
  usedMinor: number;
  usageRatio: number;
  alertRatio: number;
  state: BudgetState;
}

export interface BudgetAlert {
  budgetId: string;
  label: string;
  state: Exclude<BudgetState, "SAFE">;
  usageRatio: number;
}
