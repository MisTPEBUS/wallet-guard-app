"use server";

import { revalidatePath } from "next/cache";

import type { Budget } from "@/generated/prisma/client";
import {
  deleteBudgetSchema,
  upsertBudgetSchema,
} from "@/lib/validation/budget.schema";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { auth } from "@/server/auth/auth";
import * as budgetService from "@/server/services/budget.service";
import type { ActionResult } from "@/types/action-result";

function revalidateBudgetPaths() {
  revalidatePath("/budgets");
  revalidatePath("/dashboard");
}

function budgetError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    if (error.message === "CATEGORY_NOT_FOUND") {
      return "分類不存在、已封存，或不是支出分類";
    }
    if (error.message === "BUDGET_NOT_FOUND") {
      return "找不到這筆預算";
    }
    if (error.message === "BUDGET_SCOPE_EXISTS") {
      return "這個月份與範圍已設定預算";
    }
    if (error.message === "BUDGET_SCOPE_MISMATCH") {
      return "不可變更既有預算的月份或範圍";
    }
  }
  console.error("[budgetAction]", error);
  return fallback;
}

export async function upsertBudget(
  input: unknown,
): Promise<ActionResult<Budget>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = upsertBudgetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const budget = await budgetService.upsert(session.user.id, parsed.data);
    revalidateBudgetPaths();
    return { ok: true, data: budget };
  } catch (error) {
    return { ok: false, error: budgetError(error, "儲存預算失敗") };
  }
}

export async function deleteBudget(
  input: unknown,
): Promise<ActionResult<null>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = deleteBudgetSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await budgetService.remove(session.user.id, parsed.data.id);
    revalidateBudgetPaths();
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: budgetError(error, "刪除預算失敗") };
  }
}
