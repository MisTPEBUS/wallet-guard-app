import { z } from "zod";

export const periodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月份格式必須為 YYYY-MM");

export const budgetPeriodSchema = periodSchema;

export const upsertBudgetSchema = z.object({
  id: z.cuid("預算識別碼格式錯誤").optional(),
  categoryId: z.cuid("分類識別碼格式錯誤").nullable().default(null),
  period: budgetPeriodSchema,
  amountMinor: z
    .number("請輸入預算金額")
    .int("預算金額必須以分為單位")
    .positive("預算金額必須大於 0")
    .max(2_000_000_000, "預算金額超過上限"),
  alertRatio: z
    .number()
    .min(0.5, "提醒門檻最低為 50%")
    .max(0.95, "提醒門檻最高為 95%")
    .default(0.8),
});

export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>;

export const deleteBudgetSchema = z.object({
  id: z.cuid("預算識別碼格式錯誤"),
});
