"use client";

import { Archive, ChevronDown, ChevronUp, Pencil, Plus } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { CategoryForm } from "@/components/features/category/category-form";
import { CategoryIcon } from "@/components/features/category/category-icon";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CATEGORY_COLOR_CLASS } from "@/lib/utils/category-color";
import { cn } from "@/lib/utils/cn";
import {
  archiveCategory,
  reorderCategories,
} from "@/server/actions/category.actions";
import type { Category, TransactionType } from "@/generated/prisma/browser";

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const active = categories.filter(({ isArchived }) => !isArchived);
  const archived = categories.filter(({ isArchived }) => isArchived);
  const editing = categories.find(({ id }) => id === editingId);
  const nextSortOrder =
    Math.max(0, ...active.map(({ sortOrder }) => sortOrder)) + 1;

  async function move(category: Category, direction: -1 | 1) {
    const group = active.filter(({ type }) => type === category.type);
    const index = group.findIndex(({ id }) => id === category.id);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= group.length) return;
    const reordered = [...group];
    const target = reordered[targetIndex];
    if (!target) return;
    reordered[index] = target;
    reordered[targetIndex] = category;
    setPendingId(category.id);
    const result = await reorderCategories({
      items: reordered.map(({ id }, sortOrder) => ({ id, sortOrder })),
    });
    setPendingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("分類順序已更新");
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    router.refresh();
  }

  async function archive(id: string) {
    setPendingId(id);
    const result = await archiveCategory({ id });
    setPendingId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("分類已封存，歷史交易仍會保留");
    await queryClient.invalidateQueries({ queryKey: ["transactions"] });
    router.refresh();
  }

  function categorySection(type: TransactionType, title: string) {
    const items = active.filter((category) => category.type === type);
    return (
      <section>
        <h2 className="mb-2 text-lg font-bold">{title}</h2>
        <ul className="divide-y divide-border-subtle border-y border-border-subtle">
          {items.map((category, index) => (
            <li
              key={category.id}
              className="flex min-h-16 items-center gap-3 py-2"
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-lg text-card",
                  CATEGORY_COLOR_CLASS[category.color].bg,
                )}
              >
                <CategoryIcon name={category.icon} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{category.name}</p>
                <p className="text-xs text-text-assistive">
                  排序 {index + 1}
                </p>
              </div>
              <div className="flex items-center">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`上移 ${category.name}`}
                  disabled={index === 0 || pendingId !== null}
                  onClick={() => void move(category, -1)}
                >
                  <ChevronUp aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`下移 ${category.name}`}
                  disabled={index === items.length - 1 || pendingId !== null}
                  onClick={() => void move(category, 1)}
                >
                  <ChevronDown aria-hidden="true" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`編輯 ${category.name}`}
                  onClick={() => setEditingId(category.id)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`封存 ${category.name}`}
                    >
                      <Archive aria-hidden="true" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        封存「{category.name}」？
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        分類可能已被交易引用，因此不會硬刪除。封存後不再出現在新增交易表單，歷史交易仍會保留名稱與顏色。
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>取消</AlertDialogCancel>
                      <AlertDialogAction
                        disabled={pendingId !== null}
                        onClick={() => void archive(category.id)}
                      >
                        封存
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex justify-end">
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus aria-hidden="true" />
                新增分類
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>新增分類</DialogTitle>
              </DialogHeader>
              <CategoryForm
                nextSortOrder={nextSortOrder}
                onSuccess={() => setCreateOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
        {categorySection("EXPENSE", "支出分類")}
        {categorySection("INCOME", "收入分類")}
        {archived.length > 0 ? (
          <section>
            <h2 className="mb-2 text-lg font-bold">已封存</h2>
            <ul className="divide-y divide-border-subtle border-y border-border-subtle">
              {archived.map((category) => (
                <li
                  key={category.id}
                  className="flex min-h-14 items-center gap-3 py-2 text-muted-foreground"
                >
                  <CategoryIcon name={category.icon} />
                  <span className="flex-1 text-sm">{category.name}</span>
                  <Badge variant="secondary">已封存</Badge>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditingId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>編輯分類</DialogTitle>
          </DialogHeader>
          {editing ? (
            <CategoryForm
              category={editing}
              nextSortOrder={nextSortOrder}
              onSuccess={() => setEditingId(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
