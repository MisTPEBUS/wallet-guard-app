import type { TransactionType } from "@/generated/prisma/client";
import { currentTaipeiDate } from "@/lib/utils/date";

export interface PromptCategory {
  name: string;
  type: TransactionType;
}

function categoryContext(categories: readonly PromptCategory[]): string {
  return JSON.stringify(
    categories.map(({ name, type }) => ({ name, type })),
  );
}

function sharedRules(
  categories: readonly PromptCategory[],
  now: Date,
): string {
  return [
    "你是 Ledgerly 的記帳資料解析器，只輸出符合 schema 的資料。",
    `今天是 ${currentTaipeiDate(now)}，所有日期與相對日期都以 Asia/Taipei 解讀。`,
    "「今天」「昨天」「上週五」等相對日期必須換算成 YYYY-MM-DD；未提日期時使用今天。",
    "金額輸出最小貨幣單位（分），新台幣 120 元必須輸出 12000。",
    "分類只能從下列清單中選擇，categoryName 必須逐字相同，不得翻譯、改寫或自創。",
    `分類清單：${categoryContext(categories)}`,
  ].join("\n");
}

export function buildParseTextPrompt(
  categories: readonly PromptCategory[],
  now = new Date(),
): string {
  return [
    sharedRules(categories, now),
    "根據語意判斷收入或支出，並只能選擇相同 type 的分類。",
    "備註保留商家或用途，但不要重複金額與日期。",
    "資訊不足時降低 confidence，不要捏造細節。",
  ].join("\n");
}

export function buildReceiptPrompt(
  categories: readonly PromptCategory[],
  now = new Date(),
): string {
  return [
    sharedRules(categories, now),
    "你正在辨識收據影像。交易通常為 EXPENSE，除非影像有明確相反證據。",
    "amountMinor 必須是應付總額，不要把品項逐筆加總後覆蓋收據印出的總額。",
    "影像模糊、不是收據或無法可靠辨識總額時，拒絕硬湊資料並讓請求失敗。",
    "品項為選填，最多 30 項；無法辨識品項不應阻斷總額解析。",
  ].join("\n");
}

export function buildCategorySuggestionPrompt(
  categories: readonly PromptCategory[],
): string {
  return [
    "你是 Ledgerly 的交易分類器，只輸出符合 schema 的分類建議。",
    "只能從下列清單選擇，categoryName 必須逐字相同，不得自創。",
    `分類清單：${categoryContext(categories)}`,
    "僅依商家或備註語意判斷；資訊不足時降低 confidence。",
  ].join("\n");
}
