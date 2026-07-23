"use server";

import { revalidatePath } from "next/cache";

import {
  createTransactionSchema,
  deleteTransactionSchema,
  transactionFilterSchema,
  updateTransactionSchema,
} from "@/lib/validation/transaction.schema";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { auth } from "@/server/auth/auth";
import * as transactionService from "@/server/services/transaction.service";
import type { ActionResult } from "@/types/action-result";

function revalidateTransactionPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
}

function transactionError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    if (error.message === "CATEGORY_NOT_FOUND") {
      return "分類不存在、已封存，或與收支類型不符";
    }
    if (error.message === "TRANSACTION_NOT_FOUND") {
      return "找不到這筆交易";
    }
  }
  console.error("[transactionAction]", error);
  return fallback;
}

export async function createTransaction(
  input: unknown,
): Promise<ActionResult<transactionService.TransactionListItem>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = createTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const transaction = await transactionService.create(
      session.user.id,
      parsed.data,
    );
    revalidateTransactionPaths();
    return { ok: true, data: transaction };
  } catch (error) {
    return { ok: false, error: transactionError(error, "建立交易失敗") };
  }
}

export async function updateTransaction(
  input: unknown,
): Promise<ActionResult<transactionService.TransactionListItem>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = updateTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const transaction = await transactionService.update(
      session.user.id,
      parsed.data,
    );
    revalidateTransactionPaths();
    return { ok: true, data: transaction };
  } catch (error) {
    return { ok: false, error: transactionError(error, "更新交易失敗") };
  }
}

export async function deleteTransaction(
  input: unknown,
): Promise<ActionResult<null>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = deleteTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await transactionService.remove(session.user.id, parsed.data.id);
    revalidateTransactionPaths();
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: transactionError(error, "刪除交易失敗") };
  }
}

export async function fetchTransactionPage(
  input: unknown,
): Promise<ActionResult<transactionService.TransactionPage>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = transactionFilterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "篩選條件格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    return {
      ok: true,
      data: await transactionService.list(session.user.id, parsed.data),
    };
  } catch (error) {
    console.error("[fetchTransactionPage]", error);
    return { ok: false, error: "載入交易失敗" };
  }
}
