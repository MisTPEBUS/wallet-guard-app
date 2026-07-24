"use client";

import { Button } from "@/components/ui/button";

export default function BudgetsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <section className="rounded-xl border border-destructive bg-card p-4 md:p-5">
        <h1 className="text-lg font-bold">預算資料載入失敗</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          本月預算與使用率尚未載入；已輸入但尚未送出的資料不會受影響。
        </p>
        <Button variant="outline" className="mt-4" onClick={reset}>
          重新載入
        </Button>
      </section>
    </main>
  );
}
