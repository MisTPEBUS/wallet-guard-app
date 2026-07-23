"use client";

import { usePathname, useRouter } from "next/navigation";

import { Input } from "@/components/ui/input";

export function BudgetMonthSelector({ period }: { period: string }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <Input
      type="month"
      value={period}
      aria-label="預算月份"
      className="w-44"
      onChange={(event) => {
        router.push(`${pathname}?month=${event.target.value}`);
      }}
    />
  );
}
