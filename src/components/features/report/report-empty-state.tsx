import { ChartNoAxesCombined } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

export function ReportEmptyState({ period }: { period: string }) {
  return (
    <div className="flex min-h-64 flex-col items-start justify-center">
      <ChartNoAxesCombined
        aria-hidden="true"
        className="size-8 text-text-assistive"
      />
      <p className="mt-3 text-sm font-semibold">這個月份還沒有記帳資料</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        新增第一筆收入或支出後，這裡會開始顯示你的財務趨勢。
      </p>
      <Button asChild variant="outline" className="mt-4">
        <Link href={`/transactions?month=${period}`}>前往記帳</Link>
      </Button>
    </div>
  );
}
