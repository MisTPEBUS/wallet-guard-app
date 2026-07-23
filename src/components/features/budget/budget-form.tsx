"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { AmountInput } from "@/components/features/transaction/amount-input";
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
import {
  upsertBudgetSchema,
  type UpsertBudgetInput,
} from "@/lib/validation/budget.schema";
import { upsertBudget } from "@/server/actions/budget.actions";
import type { BudgetStatus } from "@/types/budget";
import type { Category } from "@/generated/prisma/browser";

interface BudgetFormProps {
  period: string;
  categories: Category[];
  budget?: BudgetStatus;
  onSuccess?: () => void;
}

export function BudgetForm({
  period,
  categories,
  budget,
  onSuccess,
}: BudgetFormProps) {
  const router = useRouter();
  const form = useForm<
    z.input<typeof upsertBudgetSchema>,
    unknown,
    UpsertBudgetInput
  >({
    resolver: zodResolver(upsertBudgetSchema),
    defaultValues: {
      id: budget?.id,
      categoryId: budget?.categoryId ?? null,
      period,
      amountMinor: budget?.amountMinor ?? 0,
      alertRatio: budget?.alertRatio ?? 0.8,
    },
  });

  async function onSubmit(values: UpsertBudgetInput) {
    const result = await upsertBudget(values);
    if (!result.ok) {
      for (const [field, messages] of Object.entries(
        result.fieldErrors ?? {},
      )) {
        if (
          field === "categoryId" ||
          field === "period" ||
          field === "amountMinor" ||
          field === "alertRatio"
        ) {
          form.setError(field, { message: messages[0] ?? result.error });
        }
      }
      form.setError("root", { message: result.error });
      return;
    }
    toast.success("預算已儲存");
    router.refresh();
    onSuccess?.();
  }

  return (
    <Form {...form}>
      <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>預算範圍</FormLabel>
              <Select
                disabled={Boolean(budget)}
                value={field.value ?? "TOTAL"}
                onValueChange={(value) =>
                  field.onChange(value === "TOTAL" ? null : value)
                }
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="選擇範圍" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="TOTAL">每月總預算</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="amountMinor"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>預算金額</FormLabel>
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
          name="alertRatio"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>提醒門檻（50%–95%）</FormLabel>
              <FormControl>
                <div className="relative">
                  <Input
                    type="text"
                    inputMode="numeric"
                    className="pr-10 tabular-nums"
                    value={Math.round((field.value ?? 0.8) * 100)}
                    onChange={(event) => {
                      if (!/^\d{0,2}$/.test(event.target.value)) return;
                      field.onChange(Number(event.target.value) / 100);
                    }}
                    onBlur={field.onBlur}
                    aria-invalid={fieldState.invalid}
                  />
                  <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-text-assistive">
                    %
                  </span>
                </div>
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
        <Button
          type="submit"
          className="w-full"
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "儲存中…" : "儲存預算"}
        </Button>
      </form>
    </Form>
  );
}
