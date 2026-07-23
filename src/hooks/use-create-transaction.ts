"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { CreateTransactionInput } from "@/lib/validation/transaction.schema";
import { createTransaction } from "@/server/actions/transaction.actions";

export function useCreateTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      const result = await createTransaction(input);
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}
