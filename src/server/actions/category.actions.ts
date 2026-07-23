"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import {
  archiveCategorySchema,
  createCategorySchema,
  reorderCategoriesSchema,
  updateCategorySchema,
} from "@/lib/validation/category.schema";
import { toFieldErrors } from "@/lib/validation/field-errors";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";
import type { ActionResult } from "@/types/action-result";
import type { Category } from "@/generated/prisma/client";

function revalidateCategoryPaths(userId: string) {
  revalidatePath("/settings/categories");
  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/reports");
  revalidateTag(`reports:${userId}`);
}

function categoryError(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    if (error.message === "CATEGORY_NAME_EXISTS") {
      return "同一收支類型下已有相同名稱的分類";
    }
    if (error.message === "CATEGORY_NOT_FOUND") {
      return "找不到這個分類";
    }
  }
  console.error("[categoryAction]", error);
  return fallback;
}

export async function createCategory(
  input: unknown,
): Promise<ActionResult<Category>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const category = await categoryService.create(session.user.id, parsed.data);
    revalidateCategoryPaths(session.user.id);
    return { ok: true, data: category };
  } catch (error) {
    return { ok: false, error: categoryError(error, "新增分類失敗") };
  }
}

export async function updateCategory(
  input: unknown,
): Promise<ActionResult<Category>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    const category = await categoryService.update(session.user.id, parsed.data);
    revalidateCategoryPaths(session.user.id);
    return { ok: true, data: category };
  } catch (error) {
    return { ok: false, error: categoryError(error, "更新分類失敗") };
  }
}

export async function reorderCategories(
  input: unknown,
): Promise<ActionResult<null>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = reorderCategoriesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "排序格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await categoryService.reorder(session.user.id, parsed.data);
    revalidateCategoryPaths(session.user.id);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: categoryError(error, "調整排序失敗") };
  }
}

export async function archiveCategory(
  input: unknown,
): Promise<ActionResult<null>> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "請先登入" };

  const parsed = archiveCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "輸入格式有誤",
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  try {
    await categoryService.archive(session.user.id, parsed.data.id);
    revalidateCategoryPaths(session.user.id);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: categoryError(error, "封存分類失敗") };
  }
}
