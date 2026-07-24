import { redirect } from "next/navigation";

import { DashboardBudgetSection } from "@/components/features/budget/dashboard-budget-section";
import { currentPeriod } from "@/lib/utils/date";
import { auth } from "@/server/auth/auth";
import * as budgetService from "@/server/services/budget.service";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const statuses = await budgetService.getBudgetStatuses(
    session.user.id,
    currentPeriod(),
  );

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 md:px-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          掌握本月預算與支出狀況。
        </p>
      </header>
      <DashboardBudgetSection statuses={statuses} />
    </main>
  );
}
