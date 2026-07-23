"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/generated/prisma/browser";

export function TransactionFilters({
  categories,
}: {
  categories: Category[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [keyword, setKeyword] = useState(searchParams.get("keyword") ?? "");

  function update(name: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "ALL" || !value) params.delete(name);
    else params.set(name, value);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="grid gap-3 md:grid-cols-4">
      <Input
        type="month"
        value={searchParams.get("month") ?? ""}
        aria-label="月份"
        onChange={(event) => update("month", event.target.value)}
      />
      <Select
        value={searchParams.get("type") ?? "ALL"}
        onValueChange={(value) => update("type", value)}
      >
        <SelectTrigger className="w-full" aria-label="收支類型">
          <SelectValue placeholder="全部類型" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部類型</SelectItem>
          <SelectItem value="EXPENSE">支出</SelectItem>
          <SelectItem value="INCOME">收入</SelectItem>
        </SelectContent>
      </Select>
      <Select
        value={searchParams.get("categoryId") ?? "ALL"}
        onValueChange={(value) => update("categoryId", value)}
      >
        <SelectTrigger className="w-full" aria-label="分類">
          <SelectValue placeholder="全部分類" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">全部分類</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          update("keyword", keyword.trim());
        }}
      >
        <Input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="搜尋備註"
          aria-label="搜尋備註"
        />
        <Button type="submit" size="icon" aria-label="搜尋">
          <Search aria-hidden="true" />
        </Button>
      </form>
    </div>
  );
}
