import Link from "next/link";

import { BudgetProgress } from "@/components/features/budget/budget-progress";
import { Button } from "@/components/ui/button";
import type { BudgetStatus } from "@/types/budget";

export function DashboardBudgetSection({
  statuses,
}: {
  statuses: BudgetStatus[];
}) {
  if (statuses.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 shadow-card md:p-5">
        <h2 className="text-lg font-bold">尚未設定本月預算</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          設定預算後，這裡會顯示即時使用率與超支提醒。
        </p>
        <Button asChild className="mt-4">
          <Link href="/budgets">設定本月預算</Link>
        </Button>
      </section>
    );
  }

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">預算使用狀況</h2>
        <Button asChild variant="ghost">
          <Link href="/budgets">管理預算</Link>
        </Button>
      </div>
      <div className="space-y-3">
        {statuses.map((status) => (
          <details
            key={status.id}
            open={status.state !== "SAFE"}
            className="rounded-xl border border-border bg-card p-4 shadow-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold">
              <span>{status.category?.name ?? "每月總預算"}</span>
              <span className="tabular-nums text-muted-foreground">
                {Math.round(status.usageRatio * 100)}%
              </span>
            </summary>
            <div className="mt-4">
              <BudgetProgress status={status} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
