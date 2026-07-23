import type {
  TransactionSource,
  TransactionType,
} from "@/generated/prisma/client";
import type {
  ParsedReceipt,
  ParsedTransaction,
} from "@/lib/ai/schemas";
import type { CreateTransactionInput } from "@/lib/validation/transaction.schema";
import { taipeiDateToUtc } from "@/lib/utils/date";

export interface MappableCategory {
  id: string;
  name: string;
  type: TransactionType;
}

interface MappingOptions {
  source: TransactionSource;
  rawInput?: string;
}

function normalizedName(value: string): string {
  return value.trim().normalize("NFKC").toLocaleLowerCase("zh-TW");
}

export function resolveCategoryId(
  categoryName: string,
  type: TransactionType,
  categories: readonly MappableCategory[],
): string | null {
  const expectedName = normalizedName(categoryName);
  return (
    categories.find(
      (category) =>
        category.type === type &&
        normalizedName(category.name) === expectedName,
    )?.id ?? null
  );
}

export function mapParsedTransaction(
  parsed: ParsedTransaction | ParsedReceipt,
  categories: readonly MappableCategory[],
  options: MappingOptions,
): CreateTransactionInput {
  const categoryId = resolveCategoryId(
    parsed.categoryName,
    parsed.type,
    categories,
  );
  if (!categoryId) {
    throw new Error("CATEGORY_NOT_FOUND");
  }

  const merchant = "merchant" in parsed ? parsed.merchant : undefined;
  return {
    type: parsed.type,
    categoryId,
    amountMinor: parsed.amountMinor,
    occurredAt: taipeiDateToUtc(parsed.occurredAt),
    note: parsed.note || merchant,
    source: options.source,
    rawInput: options.rawInput,
    aiConfidence: parsed.confidence,
  };
}
