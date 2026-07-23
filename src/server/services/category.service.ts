import type { Prisma, TransactionType } from "@/generated/prisma/client";
import type {
  CreateCategoryInput,
  ReorderCategoriesInput,
  UpdateCategoryInput,
} from "@/lib/validation/category.schema";
import { prisma } from "@/server/db/prisma";

const categoryOrder = [
  { type: "asc" },
  { sortOrder: "asc" },
  { createdAt: "asc" },
] satisfies Prisma.CategoryOrderByWithRelationInput[];

export async function listActive(
  userId: string,
  type?: TransactionType,
) {
  return prisma.category.findMany({
    where: {
      userId,
      isArchived: false,
      ...(type ? { type } : {}),
    },
    orderBy: categoryOrder,
  });
}

export async function listAll(userId: string) {
  return prisma.category.findMany({
    where: { userId },
    orderBy: [
      { isArchived: "asc" },
      ...categoryOrder,
    ],
  });
}

async function assertNameAvailable(
  userId: string,
  type: TransactionType,
  name: string,
  excludeId?: string,
) {
  const duplicate = await prisma.category.findFirst({
    where: {
      userId,
      type,
      name,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("CATEGORY_NAME_EXISTS");
  }
}

export async function create(userId: string, input: CreateCategoryInput) {
  await assertNameAvailable(userId, input.type, input.name);
  return prisma.category.create({
    data: { ...input, userId },
  });
}

export async function update(userId: string, input: UpdateCategoryInput) {
  const category = await prisma.category.findFirst({
    where: { id: input.id, userId },
  });
  if (!category) {
    throw new Error("CATEGORY_NOT_FOUND");
  }
  if (input.name) {
    await assertNameAvailable(userId, category.type, input.name, input.id);
  }

  const { id, ...data } = input;
  return prisma.category.update({
    where: { id, userId },
    data,
  });
}

export async function reorder(
  userId: string,
  input: ReorderCategoriesInput,
) {
  const ids = input.items.map(({ id }) => id);
  const owned = await prisma.category.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  if (owned.length !== new Set(ids).size) {
    throw new Error("CATEGORY_NOT_FOUND");
  }

  await prisma.$transaction(
    input.items.map(({ id, sortOrder }) =>
      prisma.category.update({
        where: { id, userId },
        data: { sortOrder },
      }),
    ),
  );
}

export async function archive(userId: string, id: string): Promise<void> {
  const category = await prisma.category.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!category) {
    throw new Error("CATEGORY_NOT_FOUND");
  }

  await prisma.category.update({
    where: { id, userId },
    data: { isArchived: true },
  });
}
