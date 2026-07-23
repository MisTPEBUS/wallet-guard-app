import { redirect } from "next/navigation";

import { CategoryManager } from "@/components/features/category/category-manager";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";

export default async function CategoriesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/api/auth/signin");

  const categories = await categoryService.listAll(session.user.id);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 md:px-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">分類管理</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          調整名稱、圖示、色票與顯示順序。
        </p>
      </header>
      <CategoryManager categories={categories} />
    </main>
  );
}
