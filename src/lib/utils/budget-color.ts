import type { BudgetState } from "@/types/budget";

export const BUDGET_STATE_CLASS: Record<
  BudgetState,
  { bar: string; text: string }
> = {
  SAFE: {
    bar: "[&_[data-slot=progress-indicator]]:bg-budget-safe",
    text: "text-budget-safe",
  },
  WARNING: {
    bar: "[&_[data-slot=progress-indicator]]:bg-budget-warning",
    text: "text-budget-warning",
  },
  EXCEEDED: {
    bar: "[&_[data-slot=progress-indicator]]:bg-budget-exceeded",
    text: "text-budget-exceeded",
  },
};
