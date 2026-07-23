import { redirect } from "next/navigation";

import { CreateTransactionDialog } from "@/components/features/transaction/create-transaction-dialog";
import { TransactionFilters } from "@/components/features/transaction/transaction-filters";
import { TransactionList } from "@/components/features/transaction/transaction-list";
import { currentPeriod } from "@/lib/utils/date";
import { transactionFilterSchema } from "@/lib/validation/transaction.schema";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";
import * as transactionService from "@/server/services/transaction.service";

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    type?: string;
    categoryId?: string;
    keyword?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const params = await searchParams;
  const parsed = transactionFilterSchema.safeParse({
    ...params,
    month: params.month || currentPeriod(),
    limit: 20,
  });
  const filter = parsed.success
    ? parsed.data
    : transactionFilterSchema.parse({
        month: currentPeriod(),
        limit: 20,
      });
  const [firstPage, categories] = await Promise.all([
    transactionService.list(session.user.id, filter),
    categoryService.listAll(session.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 md:px-8">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">交易紀錄</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            依日期檢視、搜尋與管理每一筆收支。
          </p>
        </div>
        <CreateTransactionDialog categories={categories} />
      </header>
      <TransactionFilters categories={categories} />
      <TransactionList
        filter={filter}
        initialData={firstPage}
        categories={categories}
      />
    </main>
  );
}
