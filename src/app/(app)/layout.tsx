import { redirect } from "next/navigation";

import { AppShell } from "@/components/features/navigation/app-shell";
import { auth } from "@/server/auth/auth";
import * as categoryService from "@/server/services/category.service";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");

  const categories = await categoryService.listActive(session.user.id);
  const categoryOptions = categories.map((category) => ({
    id: category.id,
    name: category.name,
    type: category.type,
    icon: category.icon,
    isArchived: category.isArchived,
  }));

  return (
    <AppShell
      user={{
        name: session.user.name ?? null,
        email: session.user.email ?? null,
      }}
      categories={categoryOptions}
    >
      {children}
    </AppShell>
  );
}
