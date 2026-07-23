import type { CategoryColor } from "@/generated/prisma/browser";

export const CATEGORY_COLOR_VAR: Record<CategoryColor, string> = {
  ROSE: "var(--color-cat-rose)",
  ORANGE: "var(--color-cat-orange)",
  AMBER: "var(--color-cat-amber)",
  LIME: "var(--color-cat-lime)",
  EMERALD: "var(--color-cat-emerald)",
  TEAL: "var(--color-cat-teal)",
  CYAN: "var(--color-cat-cyan)",
  BLUE: "var(--color-cat-blue)",
  INDIGO: "var(--color-cat-indigo)",
  VIOLET: "var(--color-cat-violet)",
  FUCHSIA: "var(--color-cat-fuchsia)",
  SLATE: "var(--color-cat-slate)",
};

export const CATEGORY_COLOR_CLASS: Record<
  CategoryColor,
  { bg: string; text: string; border: string }
> = {
  ROSE: { bg: "bg-cat-rose", text: "text-cat-rose", border: "border-cat-rose" },
  ORANGE: { bg: "bg-cat-orange", text: "text-cat-orange", border: "border-cat-orange" },
  AMBER: { bg: "bg-cat-amber", text: "text-cat-amber", border: "border-cat-amber" },
  LIME: { bg: "bg-cat-lime", text: "text-cat-lime", border: "border-cat-lime" },
  EMERALD: { bg: "bg-cat-emerald", text: "text-cat-emerald", border: "border-cat-emerald" },
  TEAL: { bg: "bg-cat-teal", text: "text-cat-teal", border: "border-cat-teal" },
  CYAN: { bg: "bg-cat-cyan", text: "text-cat-cyan", border: "border-cat-cyan" },
  BLUE: { bg: "bg-cat-blue", text: "text-cat-blue", border: "border-cat-blue" },
  INDIGO: { bg: "bg-cat-indigo", text: "text-cat-indigo", border: "border-cat-indigo" },
  VIOLET: { bg: "bg-cat-violet", text: "text-cat-violet", border: "border-cat-violet" },
  FUCHSIA: { bg: "bg-cat-fuchsia", text: "text-cat-fuchsia", border: "border-cat-fuchsia" },
  SLATE: { bg: "bg-cat-slate", text: "text-cat-slate", border: "border-cat-slate" },
};
