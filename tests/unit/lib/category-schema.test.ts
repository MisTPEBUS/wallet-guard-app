import { describe, expect, it } from "vitest";

import {
  createCategorySchema,
  reorderCategoriesSchema,
  updateCategorySchema,
} from "@/lib/validation/category.schema";

describe("category schemas", () => {
  it("trims names and accepts one of the fixed color tokens", () => {
    const result = createCategorySchema.safeParse({
      name: "  餐飲  ",
      type: "EXPENSE",
      icon: "utensils",
      color: "ROSE",
    });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.name).toBe("餐飲");
  });

  it("rejects arbitrary colors", () => {
    expect(
      createCategorySchema.safeParse({
        name: "餐飲",
        type: "EXPENSE",
        icon: "utensils",
        color: "#ff0000",
      }).success,
    ).toBe(false);
  });

  it("allows rename, icon, and color updates without changing type", () => {
    expect(
      updateCategorySchema.safeParse({
        id: "cm12345678901234567890123",
        name: "外食",
        icon: "utensils",
        color: "AMBER",
      }).success,
    ).toBe(true);
  });

  it("rejects negative sort positions", () => {
    expect(
      reorderCategoriesSchema.safeParse({
        items: [{ id: "cm12345678901234567890123", sortOrder: -1 }],
      }).success,
    ).toBe(false);
  });
});
