"use client";

import { Button } from "@/components/ui/button";

export default function ReportsError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-8">
      <section className="rounded-xl border border-destructive bg-card p-4 md:p-5">
        <h1 className="text-lg font-bold">報表資料載入失敗</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          收支摘要與圖表目前尚未載入，可以立即重試；既有交易資料與尚未送出的內容都不會受影響。
        </p>
        <Button variant="outline" className="mt-4" onClick={reset}>
          重新載入
        </Button>
      </section>
    </main>
  );
}
