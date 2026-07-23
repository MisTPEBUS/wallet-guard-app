"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import type { TransactionFilter } from "@/lib/validation/transaction.schema";
import { fetchTransactionPage } from "@/server/actions/transaction.actions";
import type { TransactionPage } from "@/server/services/transaction.service";

type ListFilter = Omit<TransactionFilter, "cursor">;

export function useTransactionList(
  filter: ListFilter,
  initialData: TransactionPage,
) {
  return useInfiniteQuery({
    queryKey: ["transactions", filter],
    queryFn: async ({ pageParam }) => {
      const result = await fetchTransactionPage({
        ...filter,
        cursor: pageParam,
      });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    initialPageParam: null as TransactionPage["nextCursor"],
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    initialData: {
      pages: [initialData],
      pageParams: [null],
    },
  });
}
