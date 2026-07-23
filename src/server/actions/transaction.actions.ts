"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import {
  createTransactionSchema,
  deleteTransactionSchema,
  transactionFilterSchema,
  updateTransactionSchema,
} from "@/lib/validation/transaction.schema";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { currentPeriod } from "@/lib/utils/date";
import { auth } from "@/server/auth/auth";
import * as budgetService from "@/server/services/budget.service";
import * as transactionService from "@/server/services/transaction.service";
import type { ActionResult } from "@/types/action-result";

function revalidateTransactionPaths(
  userId: string,
  periods: readonly string[],
) {
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/budgets");
  revalidatePath("/reports");
  for (const period of new Set(periods)) {
    revalidateTag(`reports:${userId}:${period}`);
  }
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
): Promise<
  ActionResult<{
    transaction: transactionService.TransactionListItem;
    budgetAlerts: budgetService.BudgetAlert[];
  }>
> {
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
    const period = currentPeriod(parsed.data.occurredAt);
    const before =
      parsed.data.type === "EXPENSE"
        ? await budgetService.getBudgetStatuses(session.user.id, period)
        : [];
    const transaction = await transactionService.create(
      session.user.id,
      parsed.data,
    );
    let budgetAlerts: budgetService.BudgetAlert[] = [];
    if (parsed.data.type === "EXPENSE") {
      try {
        budgetAlerts = await budgetService.getThresholdCrossings(
          session.user.id,
          period,
          before,
        );
      } catch (alertError) {
        console.error("[createTransaction:budgetAlert]", alertError);
      }
    }
    revalidateTransactionPaths(session.user.id, [period]);
    return {
      ok: true,
      data: { transaction, budgetAlerts },
    };
  } catch (error) {
    return { ok: false, error: transactionError(error, "建立交易失敗") };
  }
}

export async function updateTransaction(
  input: unknown,
): Promise<
  ActionResult<{
    transaction: transactionService.TransactionListItem;
    budgetAlerts: budgetService.BudgetAlert[];
  }>
> {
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
    const existing = await transactionService.getById(
      session.user.id,
      parsed.data.id,
    );
    if (!existing) {
      return { ok: false, error: "找不到這筆交易" };
    }
    const effectiveType = parsed.data.type ?? existing.type;
    const effectiveDate = parsed.data.occurredAt ?? existing.occurredAt;
    const period = currentPeriod(effectiveDate);
    const previousPeriod = currentPeriod(existing.occurredAt);
    const before =
      effectiveType === "EXPENSE"
        ? await budgetService.getBudgetStatuses(session.user.id, period)
        : [];
    const transaction = await transactionService.update(
      session.user.id,
      parsed.data,
    );
    let budgetAlerts: budgetService.BudgetAlert[] = [];
    if (effectiveType === "EXPENSE") {
      try {
        budgetAlerts = await budgetService.getThresholdCrossings(
          session.user.id,
          period,
          before,
        );
      } catch (alertError) {
        console.error("[updateTransaction:budgetAlert]", alertError);
      }
    }
    revalidateTransactionPaths(session.user.id, [previousPeriod, period]);
    return { ok: true, data: { transaction, budgetAlerts } };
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
    const existing = await transactionService.getById(
      session.user.id,
      parsed.data.id,
    );
    if (!existing) {
      return { ok: false, error: "找不到這筆交易" };
    }
    await transactionService.remove(session.user.id, parsed.data.id);
    revalidateTransactionPaths(session.user.id, [
      currentPeriod(existing.occurredAt),
    ]);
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
