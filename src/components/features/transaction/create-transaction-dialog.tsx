"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { TransactionForm } from "@/components/features/transaction/transaction-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Category } from "@/generated/prisma/browser";

export type CreateTransactionCategory = Pick<
  Category,
  "id" | "name" | "type" | "icon" | "isArchived"
>;

export function CreateTransactionDialog({
  categories,
  trigger,
}: {
  categories: CreateTransactionCategory[];
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus aria-hidden="true" />
            新增交易
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>新增交易</DialogTitle>
        </DialogHeader>
        <TransactionForm
          categories={categories}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
