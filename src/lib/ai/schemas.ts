import { z } from "zod";

import { transactionTypeSchema } from "@/lib/validation/transaction.schema";

export const parsedTransactionSchema = z.object({
  type: transactionTypeSchema.describe("交易類型，只能是 INCOME 或 EXPENSE"),
  amountMinor: z
    .number()
    .int()
    .positive()
    .describe("金額，單位為分；例如 NT$120 應回傳 12000"),
  categoryName: z
    .string()
    .trim()
    .min(1)
    .describe("必須從 system prompt 提供的同類型分類清單中原樣挑選，不可自創"),
  occurredAt: z
    .iso.date()
    .describe("Asia/Taipei 時區的 YYYY-MM-DD 日期；未提及時使用今日"),
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .describe("交易備註；沒有可辨識內容時省略"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("對整筆解析結果的信心分數，介於 0 到 1"),
});

export type ParsedTransaction = z.infer<typeof parsedTransactionSchema>;

const receiptItemSchema = z.object({
  name: z.string().trim().min(1).describe("收據品項名稱"),
  amountMinor: z
    .number()
    .int()
    .nonnegative()
    .describe("品項金額，單位為分"),
});

export const parsedReceiptSchema = parsedTransactionSchema.extend({
  merchant: z
    .string()
    .trim()
    .max(100)
    .optional()
    .describe("收據上的店家名稱；無法辨識時省略"),
  items: z
    .array(receiptItemSchema)
    .max(30)
    .optional()
    .describe("可辨識的收據品項，最多 30 項；無法辨識時省略"),
});

export type ParsedReceipt = z.infer<typeof parsedReceiptSchema>;

export const categorySuggestionSchema = z.object({
  categoryName: z
    .string()
    .trim()
    .min(1)
    .describe("必須從 system prompt 提供的分類名稱中原樣挑選，不可自創"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("對分類建議的信心分數，介於 0 到 1"),
});

export const categorySuggestionResponseSchema = z.object({
  categoryId: z.string().cuid().describe("使用者所屬分類的識別碼"),
  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe("對分類建議的信心分數，介於 0 到 1"),
});

export type CategorySuggestionResponse = z.infer<
  typeof categorySuggestionResponseSchema
>;
