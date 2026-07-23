import { Progress } from "@/components/ui/progress";
import { BUDGET_STATE_CLASS } from "@/lib/utils/budget-color";
import { cn } from "@/lib/utils/cn";
import { formatMoney } from "@/lib/utils/money";
import type { BudgetStatus } from "@/types/budget";

export function BudgetProgress({ status }: { status: BudgetStatus }) {
  const percentage = Math.round(status.usageRatio * 100);
  const progressValue = Math.min(percentage, 100);
  const label =
    status.state === "SAFE"
      ? "安全"
      : status.state === "WARNING"
        ? "接近預算"
        : "已超支";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className={cn("font-semibold", BUDGET_STATE_CLASS[status.state].text)}>
          {label}
        </span>
        <span className="tabular-nums text-muted-foreground">
          {percentage}%
        </span>
      </div>
      <Progress
        value={progressValue}
        className={BUDGET_STATE_CLASS[status.state].bar}
        aria-label={`${label}，已使用 ${percentage}%`}
      />
      <p className="flex justify-between gap-3 text-xs text-text-assistive">
        <span className="tabular-nums">已用 {formatMoney(status.usedMinor)}</span>
        <span className="tabular-nums">
          預算 {formatMoney(status.amountMinor)}
        </span>
      </p>
    </div>
  );
}
