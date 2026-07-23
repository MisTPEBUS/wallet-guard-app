import type {
  CategoryColor,
  Prisma,
  TransactionType,
} from "@/generated/prisma/client";

import { prisma } from "@/server/db/prisma";

type DefaultCategory = {
  name: string;
  type: TransactionType;
  icon: string;
  color: CategoryColor;
};

export const DEFAULT_CATEGORIES = [
  { name: "餐飲", type: "EXPENSE", icon: "utensils", color: "ORANGE" },
  { name: "交通", type: "EXPENSE", icon: "bus", color: "BLUE" },
  { name: "購物", type: "EXPENSE", icon: "shopping-bag", color: "ROSE" },
  { name: "居住", type: "EXPENSE", icon: "house", color: "TEAL" },
  { name: "娛樂", type: "EXPENSE", icon: "gamepad-2", color: "VIOLET" },
  { name: "醫療", type: "EXPENSE", icon: "heart-pulse", color: "EMERALD" },
  { name: "教育", type: "EXPENSE", icon: "graduation-cap", color: "INDIGO" },
  { name: "人情", type: "EXPENSE", icon: "gift", color: "FUCHSIA" },
  { name: "其他", type: "EXPENSE", icon: "ellipsis", color: "SLATE" },
  { name: "薪資", type: "INCOME", icon: "briefcase-business", color: "TEAL" },
  { name: "獎金", type: "INCOME", icon: "trophy", color: "AMBER" },
  { name: "投資", type: "INCOME", icon: "chart-no-axes-combined", color: "BLUE" },
  { name: "其他收入", type: "INCOME", icon: "circle-plus", color: "SLATE" },
] as const satisfies readonly DefaultCategory[];

export async function seedDefaultCategories(userId: string) {
  const data: Prisma.CategoryCreateManyInput[] = DEFAULT_CATEGORIES.map(
    (category, sortOrder) => ({ ...category, sortOrder, userId }),
  );

  await prisma.category.createMany({ data, skipDuplicates: true });
}
