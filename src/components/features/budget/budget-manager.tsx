"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { BudgetForm } from "@/components/features/budget/budget-form";
import { BudgetProgress } from "@/components/features/budget/budget-progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { deleteBudget } from "@/server/actions/budget.actions";
import type { BudgetStatus } from "@/types/budget";
import type { Category } from "@/generated/prisma/browser";

interface BudgetManagerProps {
  period: string;
  statuses: BudgetStatus[];
  categories: Category[];
}

export function BudgetManager({
  period,
  statuses,
  categories,
}: BudgetManagerProps) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const editing = statuses.find(({ id }) => id === editingId);

  async function remove(id: string) {
    setDeletingId(id);
    const result = await deleteBudget({ id });
    setDeletingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("預算已刪除");
    router.refresh();
  }

  return (
    <>
      <div className="flex justify-end">
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus aria-hidden="true" />
              新增預算
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>設定預算</DialogTitle>
            </DialogHeader>
            <BudgetForm
              period={period}
              categories={categories}
              onSuccess={() => setCreateOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {statuses.length === 0 ? (
        <section className="rounded-xl border border-border bg-card p-4 shadow-card md:p-5">
          <h2 className="text-lg font-bold">尚未設定本月預算</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            設定總預算或分類預算後，就能追蹤本月使用率與超支狀態。
          </p>
          <Button className="mt-4" onClick={() => setCreateOpen(true)}>
            設定本月預算
          </Button>
        </section>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {statuses.map((status) => (
            <article
              key={status.id}
              className="rounded-xl border border-border bg-card p-4 shadow-card md:p-5"
            >
              <header className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-card-title font-semibold">
                    {status.category?.name ?? "每月總預算"}
                  </h2>
                  <p className="mt-1 text-xs text-text-assistive">
                    提醒門檻{" "}
                    <span className="tabular-nums">
                      {Math.round(status.alertRatio * 100)}%
                    </span>
                  </p>
                </div>
                <div className="flex">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`編輯 ${status.category?.name ?? "總預算"}`}
                    onClick={() => setEditingId(status.id)}
                  >
                    <Pencil aria-hidden="true" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`刪除 ${status.category?.name ?? "總預算"}`}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>確定刪除這筆預算？</AlertDialogTitle>
                        <AlertDialogDescription>
                          交易資料不會被刪除，但本月將不再追蹤這個範圍的預算狀態。
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>取消</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={deletingId !== null}
                          onClick={() => void remove(status.id)}
                        >
                          刪除
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </header>
              <BudgetProgress status={status} />
            </article>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditingId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>編輯預算</DialogTitle>
          </DialogHeader>
          {editing ? (
            <BudgetForm
              period={period}
              categories={categories}
              budget={editing}
              onSuccess={() => setEditingId(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
