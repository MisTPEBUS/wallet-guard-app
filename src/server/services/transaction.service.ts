import type { Prisma } from "@/generated/prisma/client";
import type {
  CreateTransactionInput,
  TransactionCursor,
  TransactionFilter,
  UpdateTransactionInput,
} from "@/lib/validation/transaction.schema";
import { getMonthRange } from "@/lib/utils/date";
import { prisma } from "@/server/db/prisma";

const transactionWithCategory = {
  category: {
    select: {
      id: true,
      name: true,
      icon: true,
      color: true,
      isArchived: true,
    },
  },
} satisfies Prisma.TransactionInclude;

export type TransactionListItem = Prisma.TransactionGetPayload<{
  include: typeof transactionWithCategory;
}>;

export interface TransactionPage {
  items: TransactionListItem[];
  nextCursor: TransactionCursor | null;
}

function cursorWhere(cursor: TransactionCursor): Prisma.TransactionWhereInput {
  return {
    OR: [
      { occurredAt: { lt: cursor.occurredAt } },
      {
        occurredAt: cursor.occurredAt,
        id: { lt: cursor.id },
      },
    ],
  };
}

export async function list(
  userId: string,
  filter: TransactionFilter,
): Promise<TransactionPage> {
  const monthRange = filter.month ? getMonthRange(filter.month) : null;
  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.categoryId ? { categoryId: filter.categoryId } : {}),
    ...(filter.keyword
      ? { note: { contains: filter.keyword, mode: "insensitive" } }
      : {}),
    ...(monthRange
      ? { occurredAt: { gte: monthRange.start, lt: monthRange.end } }
      : {}),
    ...(filter.cursor ? cursorWhere(filter.cursor) : {}),
  };
  const rows = await prisma.transaction.findMany({
    where,
    include: transactionWithCategory,
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    take: filter.limit + 1,
  });
  const hasMore = rows.length > filter.limit;
  const items = hasMore ? rows.slice(0, filter.limit) : rows;
  const last = items.at(-1);

  return {
    items,
    nextCursor:
      hasMore && last
        ? { occurredAt: last.occurredAt, id: last.id }
        : null,
  };
}

export async function getById(userId: string, id: string) {
  return prisma.transaction.findFirst({
    where: { id, userId },
    include: transactionWithCategory,
  });
}

async function assertCategory(
  userId: string,
  categoryId: string,
  type: CreateTransactionInput["type"],
) {
  const category = await prisma.category.findFirst({
    where: {
      id: categoryId,
      userId,
      type,
      isArchived: false,
    },
    select: { id: true },
  });
  if (!category) {
    throw new Error("CATEGORY_NOT_FOUND");
  }
}

export async function create(userId: string, input: CreateTransactionInput) {
  await assertCategory(userId, input.categoryId, input.type);

  return prisma.transaction.create({
    data: {
      userId,
      type: input.type,
      categoryId: input.categoryId,
      amountMinor: input.amountMinor,
      occurredAt: input.occurredAt,
      note: input.note || null,
      source: input.source,
      rawInput: input.rawInput,
      aiConfidence: input.aiConfidence,
    },
    include: transactionWithCategory,
  });
}

export async function update(userId: string, input: UpdateTransactionInput) {
  const existing = await prisma.transaction.findFirst({
    where: { id: input.id, userId },
    select: { id: true, categoryId: true, type: true },
  });
  if (!existing) {
    throw new Error("TRANSACTION_NOT_FOUND");
  }

  const type = input.type ?? existing.type;
  const categoryId = input.categoryId ?? existing.categoryId;
  await assertCategory(userId, categoryId, type);

  const { id, note, ...data } = input;
  return prisma.transaction.update({
    where: { id, userId },
    data: {
      ...data,
      ...(note !== undefined ? { note: note || null } : {}),
    },
    include: transactionWithCategory,
  });
}

export async function remove(userId: string, id: string): Promise<void> {
  const existing = await prisma.transaction.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("TRANSACTION_NOT_FOUND");
  }

  await prisma.transaction.delete({
    where: { id, userId },
  });
}
