import { z } from "zod";

import {
  TransactionSource,
  TransactionType,
} from "@/generated/prisma/browser";

export const transactionTypeSchema = z.enum(TransactionType);
export const transactionSourceSchema = z.enum(TransactionSource);

export const createTransactionSchema = z.object({
  type: transactionTypeSchema,
  categoryId: z.cuid("請選擇分類"),
  amountMinor: z
    .number("請輸入金額")
    .int("金額必須以分為單位")
    .positive("金額必須大於 0")
    .max(2_000_000_000, "金額超過上限"),
  occurredAt: z.coerce.date("請選擇日期"),
  note: z.string().trim().max(200, "備註最多 200 字").optional(),
  source: transactionSourceSchema.default("MANUAL"),
  rawInput: z.string().max(500).optional(),
  aiConfidence: z.number().min(0).max(1).optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

export const updateTransactionSchema = createTransactionSchema
  .omit({ source: true, rawInput: true, aiConfidence: true })
  .partial()
  .extend({ id: z.cuid("交易識別碼格式錯誤") });

export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export const deleteTransactionSchema = z.object({
  id: z.cuid("交易識別碼格式錯誤"),
});

export const transactionCursorSchema = z.object({
  occurredAt: z.coerce.date(),
  id: z.cuid(),
});

export type TransactionCursor = z.infer<typeof transactionCursorSchema>;

export const transactionFilterSchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "月份格式必須為 YYYY-MM")
    .optional(),
  type: transactionTypeSchema.optional(),
  categoryId: z.cuid().optional(),
  keyword: z.string().trim().max(200).optional(),
  cursor: transactionCursorSchema.nullable().optional(),
  limit: z.number().int().min(1).max(50).default(20),
});

export type TransactionFilter = z.infer<typeof transactionFilterSchema>;
