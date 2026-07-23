"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Pencil, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CategoryIcon } from "@/components/features/category/category-icon";
import { TransactionForm } from "@/components/features/transaction/transaction-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTransactionList } from "@/hooks/use-transaction-list";
import type { TransactionFilter } from "@/lib/validation/transaction.schema";
import { formatDate, formatDateInput } from "@/lib/utils/date";
import { formatMoney } from "@/lib/utils/money";
import { cn } from "@/lib/utils/cn";
import { deleteTransaction } from "@/server/actions/transaction.actions";
import type { TransactionPage } from "@/server/services/transaction.service";
import type { Category } from "@/generated/prisma/browser";

type ListFilter = Omit<TransactionFilter, "cursor">;

interface TransactionListProps {
  filter: ListFilter;
  initialData: TransactionPage;
  categories: Category[];
}

export function TransactionList({
  filter,
  initialData,
  categories,
}: TransactionListProps) {
  const queryClient = useQueryClient();
  const query = useTransactionList(filter, initialData);
  const [editingId, setEditingId] = useState<string | null>(null);
  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteTransaction({ id });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      toast.success("交易已刪除，相關統計已同步更新");
    },
  });
  const transactions = query.data.pages.flatMap((page) => page.items);
  const editing = transactions.find(({ id }) => id === editingId);
  const groups = new Map<string, typeof transactions>();

  for (const transaction of transactions) {
    const key = formatDateInput(transaction.occurredAt);
    groups.set(key, [...(groups.get(key) ?? []), transaction]);
  }

  if (query.isError) {
    return (
      <div className="border border-destructive p-4 text-sm">
        <p className="font-semibold">交易資料載入失敗</p>
        <p className="mt-1 text-muted-foreground">
          已載入的內容仍會保留，你可以再試一次。
        </p>
        <Button
          variant="outline"
          className="mt-3"
          onClick={() => void query.refetch()}
        >
          重新載入
        </Button>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="border border-border p-5 text-sm">
        <p className="font-semibold">目前沒有符合條件的交易</p>
        <p className="mt-1 text-muted-foreground">
          調整篩選條件，或新增第一筆收入或支出。
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-5">
        {[...groups.entries()].map(([date, items]) => {
          const subtotal = items.reduce(
            (sum, item) =>
              sum +
              (item.type === "INCOME"
                ? item.amountMinor
                : -item.amountMinor),
            0,
          );
          return (
            <section key={date}>
              <header className="mb-1 flex items-center justify-between border-b border-border-subtle py-2 text-sm">
                <h2 className="font-semibold">{formatDate(items[0]!.occurredAt)}</h2>
                <span className="tabular-nums text-muted-foreground">
                  當日小計 {subtotal >= 0 ? "+" : "−"}
                  {formatMoney(Math.abs(subtotal))}
                </span>
              </header>
              <ul className="divide-y divide-border-subtle">
                {items.map((transaction) => (
                  <li
                    key={transaction.id}
                    className="flex min-h-14 items-center gap-3 py-2"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <CategoryIcon name={transaction.category.icon} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {transaction.note || transaction.category.name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-text-assistive">
                        <span>{transaction.category.name}</span>
                        {transaction.source !== "MANUAL" ? (
                          <Badge variant="secondary">
                            <Sparkles aria-hidden="true" />
                            AI 來源
                          </Badge>
                        ) : null}
                        {transaction.aiConfidence !== null &&
                        transaction.aiConfidence < 0.7 ? (
                          <Badge variant="outline">
                            <AlertTriangle aria-hidden="true" />
                            待複核
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "tabular-nums text-sm font-semibold",
                          transaction.type === "INCOME"
                            ? "text-income"
                            : "text-expense",
                        )}
                      >
                        {transaction.type === "INCOME" ? "+" : "−"}
                        {formatMoney(transaction.amountMinor)}
                      </p>
                      <div className="mt-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label="編輯交易"
                          onClick={() => setEditingId(transaction.id)}
                        >
                          <Pencil aria-hidden="true" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="刪除交易"
                            >
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>確定刪除這筆交易？</AlertDialogTitle>
                              <AlertDialogDescription>
                                刪除「
                                {transaction.note || transaction.category.name}{" "}
                                {formatMoney(transaction.amountMinor)}
                                」後，會同步更新本月支出、預算與分析結果。
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>取消</AlertDialogCancel>
                              <AlertDialogAction
                                disabled={removeMutation.isPending}
                                onClick={() =>
                                  removeMutation.mutate(transaction.id)
                                }
                              >
                                刪除
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        {query.hasNextPage ? (
          <Button
            variant="outline"
            className="w-full"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "載入中…" : "載入更多"}
          </Button>
        ) : null}
      </div>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditingId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>編輯交易</DialogTitle>
          </DialogHeader>
          {editing ? (
            <TransactionForm
              categories={categories}
              transaction={editing}
              onSuccess={() => setEditingId(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
