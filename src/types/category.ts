export const CATEGORY_KINDS = {
  EXPENSE: "EXPENSE",
  INCOME: "INCOME",
} as const;

export type CategoryKind = (typeof CATEGORY_KINDS)[keyof typeof CATEGORY_KINDS];

export interface CategoryDto {
  id: string;
  name: string;
  icon: string;
  color: string;
  kind: CategoryKind;
}
