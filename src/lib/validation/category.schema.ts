import { z } from "zod";

import { CategoryColor } from "@/generated/prisma/browser";
import { transactionTypeSchema } from "@/lib/validation/transaction.schema";

export const categoryColorSchema = z.enum(CategoryColor);

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "請輸入分類名稱").max(20, "分類名稱最多 20 字"),
  type: transactionTypeSchema,
  icon: z.string().trim().min(1, "請選擇圖示").max(40),
  color: categoryColorSchema,
  sortOrder: z.number().int().nonnegative().default(0),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema
  .pick({ name: true, icon: true, color: true })
  .partial()
  .extend({ id: z.cuid("分類識別碼格式錯誤") });

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const archiveCategorySchema = z.object({
  id: z.cuid("分類識別碼格式錯誤"),
});

export const reorderCategoriesSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.cuid("分類識別碼格式錯誤"),
        sortOrder: z.number().int().nonnegative(),
      }),
    )
    .min(1),
});

export type ReorderCategoriesInput = z.infer<
  typeof reorderCategoriesSchema
>;
