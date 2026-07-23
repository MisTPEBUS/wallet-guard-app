import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="w-full max-w-sm space-y-6 text-left">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">WalletGuard</h1>
          <p className="text-sm text-muted-foreground">
            登入後開始整理你的日常收支。
          </p>
        </div>
        <Button asChild className="w-full">
          <Link href="/api/auth/signin">登入</Link>
        </Button>
      </section>
    </main>
  );
}
