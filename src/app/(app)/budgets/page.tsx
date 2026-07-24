import { redirect } from "next/navigation";

import { BudgetManager } from "@/components/features/budget/budget-manager";
import { BudgetMonthSelector } from "@/components/features/budget/budget-month-selector";
import { budgetPeriodSchema } from "@/lib/validation/budget.schema";
import { currentPeriod } from "@/lib/utils/date";
import { auth } from "@/server/auth/auth";
import * as budgetService from "@/server/services/budget.service";
import * as categoryService from "@/server/services/category.service";

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const { month } = await searchParams;
  const periodResult = budgetPeriodSchema.safeParse(month);
  const period = periodResult.success ? periodResult.data : currentPeriod();
  const [statuses, categories] = await Promise.all([
    budgetService.getBudgetStatuses(session.user.id, period),
    categoryService.listActive(session.user.id, "EXPENSE"),
  ]);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">預算管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            總預算與分類預算可以同時設定。
          </p>
        </div>
        <BudgetMonthSelector period={period} />
      </header>
      <BudgetManager
        period={period}
        statuses={statuses}
        categories={categories}
      />
    </main>
  );
}
