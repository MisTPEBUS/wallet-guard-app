"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import {
  CATEGORY_ICONS,
  CategoryIcon,
} from "@/components/features/category/category-icon";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createCategorySchema,
  type CreateCategoryInput,
} from "@/lib/validation/category.schema";
import { CATEGORY_COLOR_CLASS } from "@/lib/utils/category-color";
import { cn } from "@/lib/utils/cn";
import {
  createCategory,
  updateCategory,
} from "@/server/actions/category.actions";
import { CategoryColor, type Category } from "@/generated/prisma/browser";

interface CategoryFormProps {
  category?: Category;
  nextSortOrder: number;
  onSuccess?: () => void;
}

export function CategoryForm({
  category,
  nextSortOrder,
  onSuccess,
}: CategoryFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<
    z.input<typeof createCategorySchema>,
    unknown,
    CreateCategoryInput
  >({
    resolver: zodResolver(createCategorySchema),
    defaultValues: category
      ? {
          name: category.name,
          type: category.type,
          icon: category.icon,
          color: category.color,
          sortOrder: category.sortOrder,
        }
      : {
          name: "",
          type: "EXPENSE",
          icon: "wallet",
          color: "TEAL",
          sortOrder: nextSortOrder,
        },
  });

  async function onSubmit(values: CreateCategoryInput) {
    const result = category
      ? await updateCategory({
          id: category.id,
          name: values.name,
          icon: values.icon,
          color: values.color,
        })
      : await createCategory(values);

    if (!result.ok) {
      for (const [field, messages] of Object.entries(
        result.fieldErrors ?? {},
      )) {
        if (
          field === "name" ||
          field === "type" ||
          field === "icon" ||
          field === "color" ||
          field === "sortOrder"
        ) {
          form.setError(field, { message: messages[0] ?? result.error });
        }
      }
      form.setError("root", { message: result.error });
      return;
    }

    toast.success(category ? "分類已更新" : "分類已新增");
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    router.refresh();
    onSuccess?.();
  }

  return (
    <Form {...form}>
      <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
        {!category ? (
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>類型</FormLabel>
                <Tabs value={field.value} onValueChange={field.onChange}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="EXPENSE">支出</TabsTrigger>
                    <TabsTrigger value="INCOME">收入</TabsTrigger>
                  </TabsList>
                </Tabs>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : null}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>名稱</FormLabel>
              <FormControl>
                <Input {...field} maxLength={20} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="icon"
          render={({ field }) => (
            <FormItem>
              <FormLabel>圖示</FormLabel>
              <div className="grid grid-cols-7 gap-2">
                {CATEGORY_ICONS.map((icon) => (
                  <button
                    key={icon}
                    type="button"
                    aria-label={`選擇 ${icon} 圖示`}
                    aria-pressed={field.value === icon}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-lg border bg-card",
                      field.value === icon
                        ? "border-primary bg-brand-subtle"
                        : "border-border",
                    )}
                    onClick={() => field.onChange(icon)}
                  >
                    <CategoryIcon name={icon} />
                  </button>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="color"
          render={({ field }) => (
            <FormItem>
              <FormLabel>顏色</FormLabel>
              <div className="grid grid-cols-6 gap-3">
                {Object.values(CategoryColor).map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`選擇 ${color} 色票`}
                    aria-pressed={field.value === color}
                    className={cn(
                      "flex size-11 items-center justify-center rounded-lg border bg-card",
                      field.value === color
                        ? CATEGORY_COLOR_CLASS[color].border
                        : "border-border",
                    )}
                    onClick={() => field.onChange(color)}
                  >
                    <span
                      className={cn(
                        "size-6 rounded-full",
                        CATEGORY_COLOR_CLASS[color].bg,
                      )}
                    />
                  </button>
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        {form.formState.errors.root?.message ? (
          <p className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="size-4" aria-hidden="true" />
            {form.formState.errors.root.message}
          </p>
        ) : null}
        <Button
          type="submit"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting
            ? "儲存中…"
            : category
              ? "儲存變更"
              : "新增分類"}
        </Button>
      </form>
    </Form>
  );
}
