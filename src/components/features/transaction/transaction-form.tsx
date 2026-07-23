"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { AmountInput } from "@/components/features/transaction/amount-input";
import { CategoryIcon } from "@/components/features/category/category-icon";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useCreateTransaction } from "@/hooks/use-create-transaction";
import { useCategorySuggestion } from "@/hooks/use-category-suggestion";
import {
  createTransactionSchema,
  type CreateTransactionInput,
} from "@/lib/validation/transaction.schema";
import {
  currentTaipeiDate,
  formatDateInput,
  taipeiDateToUtc,
} from "@/lib/utils/date";
import { formatMoney } from "@/lib/utils/money";
import { updateTransaction } from "@/server/actions/transaction.actions";
import type { Category, Transaction } from "@/generated/prisma/browser";

type CategoryOption = Pick<
  Category,
  "id" | "name" | "type" | "icon" | "isArchived"
>;

interface TransactionFormProps {
  categories: CategoryOption[];
  transaction?: Transaction;
  initialValues?: Partial<CreateTransactionInput>;
  enableCategorySuggestion?: boolean;
  onSuccess?: () => void;
}

export function TransactionForm({
  categories,
  transaction,
  initialValues,
  enableCategorySuggestion = true,
  onSuccess,
}: TransactionFormProps) {
  const queryClient = useQueryClient();
  const createMutation = useCreateTransaction();
  const suggestionMutation = useCategorySuggestion();
  const userSelectedCategoryRef = useRef(false);
  const [suggestion, setSuggestion] = useState<{
    categoryId: string;
    confidence: number;
  } | null>(null);
  const updateMutation = useMutation({
    mutationFn: async (input: CreateTransactionInput) => {
      if (!transaction) throw new Error("缺少交易資料");
      const result = await updateTransaction({ id: transaction.id, ...input });
      if (!result.ok) throw new Error(result.error);
      return result.data;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
  const form = useForm<
    z.input<typeof createTransactionSchema>,
    unknown,
    CreateTransactionInput
  >({
    resolver: zodResolver(createTransactionSchema),
    defaultValues: transaction
      ? {
          type: transaction.type,
          categoryId: transaction.categoryId,
          amountMinor: transaction.amountMinor,
          occurredAt: transaction.occurredAt,
          note: transaction.note ?? "",
          source: transaction.source,
          rawInput: transaction.rawInput ?? undefined,
          aiConfidence: transaction.aiConfidence ?? undefined,
        }
      : {
          type: "EXPENSE",
          categoryId: "",
          amountMinor: 0,
          occurredAt: taipeiDateToUtc(currentTaipeiDate()),
          note: "",
          source: "MANUAL",
          ...initialValues,
        },
  });
  const selectedType = form.watch("type");
  const visibleCategories = categories.filter(
    (category) =>
      category.type === selectedType && !category.isArchived,
  );
  const pending = createMutation.isPending || updateMutation.isPending;

  async function onSubmit(values: CreateTransactionInput) {
    try {
      if (transaction) {
        const updated = await updateMutation.mutateAsync(values);
        const budgetDescription = updated.budgetAlerts
          .map((alert) => {
            const percent = Math.round(alert.usageRatio * 100);
            return alert.state === "EXCEEDED"
              ? `${alert.label}已超支（${percent}%）`
              : `${alert.label}已達提醒門檻（${percent}%）`;
          })
          .join("、");
        toast.success(`已更新 ${formatMoney(values.amountMinor)} 交易`, {
          description: budgetDescription || undefined,
        });
      } else {
        const created = await createMutation.mutateAsync(values);
        const budgetDescription = created.budgetAlerts
          .map((alert) => {
            const percent = Math.round(alert.usageRatio * 100);
            return alert.state === "EXCEEDED"
              ? `${alert.label}已超支（${percent}%）`
              : `${alert.label}已達提醒門檻（${percent}%）`;
          })
          .join("、");
        toast.success(`已新增 ${formatMoney(values.amountMinor)} 交易`, {
          description: budgetDescription || undefined,
        });
        form.reset({
          type: "EXPENSE",
          categoryId: "",
          amountMinor: 0,
          occurredAt: taipeiDateToUtc(currentTaipeiDate()),
          note: "",
          source: "MANUAL",
        });
      }
      onSuccess?.();
    } catch (error) {
      form.setError("root", {
        message: error instanceof Error ? error.message : "儲存失敗",
      });
    }
  }

  return (
    <Form {...form}>
      <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>類型</FormLabel>
              <Tabs
                value={field.value}
                onValueChange={(value) => {
                  if (value !== "INCOME" && value !== "EXPENSE") return;
                  field.onChange(value);
                  form.setValue("categoryId", "", {
                    shouldValidate: true,
                  });
                  userSelectedCategoryRef.current = false;
                  setSuggestion(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="EXPENSE">支出</TabsTrigger>
                  <TabsTrigger value="INCOME">收入</TabsTrigger>
                </TabsList>
              </Tabs>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amountMinor"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>金額</FormLabel>
              <FormControl>
                <AmountInput
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  aria-invalid={fieldState.invalid}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>分類</FormLabel>
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  userSelectedCategoryRef.current = true;
                  setSuggestion(null);
                }}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="選擇分類" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {visibleCategories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <CategoryIcon name={category.icon} />
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {suggestion ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => {
                    form.setValue("categoryId", suggestion.categoryId, {
                      shouldDirty: true,
                      shouldValidate: true,
                    });
                    userSelectedCategoryRef.current = true;
                    setSuggestion(null);
                  }}
                >
                  套用建議：
                  {categories.find(
                    (category) => category.id === suggestion.categoryId,
                  )?.name ?? "分類"}
                  <span className="tabular-nums text-muted-foreground">
                    {Math.round(suggestion.confidence * 100)}%
                  </span>
                </Button>
              ) : null}
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="occurredAt"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>日期</FormLabel>
              <FormControl>
                <Input
                  type="date"
                  value={formatDateInput(
                    field.value instanceof Date
                      ? field.value
                      : taipeiDateToUtc(currentTaipeiDate()),
                  )}
                  onChange={(event) => {
                    try {
                      field.onChange(taipeiDateToUtc(event.target.value));
                    } catch {
                      return;
                    }
                  }}
                  aria-invalid={fieldState.invalid}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>備註</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value ?? ""}
                  placeholder="選填，最多 200 字"
                  maxLength={200}
                  onBlur={async () => {
                    field.onBlur();
                    const merchant = field.value?.trim();
                    if (
                      !enableCategorySuggestion ||
                      !merchant ||
                      form.getValues("categoryId") ||
                      userSelectedCategoryRef.current
                    ) {
                      return;
                    }
                    const result = await suggestionMutation.mutateAsync({
                      merchant,
                      type: selectedType,
                    });
                    if (
                      result &&
                      result.confidence >= 0.6 &&
                      !userSelectedCategoryRef.current &&
                      !form.getValues("categoryId")
                    ) {
                      setSuggestion(result);
                    }
                  }}
                />
              </FormControl>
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

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "儲存中…" : transaction ? "儲存變更" : "新增交易"}
        </Button>
      </form>
    </Form>
  );
}
