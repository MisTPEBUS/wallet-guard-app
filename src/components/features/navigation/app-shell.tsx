"use client";

import {
  ChartNoAxesCombined,
  CircleUserRound,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Plus,
  Tags,
  WalletCards,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { type CreateTransactionCategory } from "@/components/features/transaction/create-transaction-dialog";
import { QuickEntrySheet } from "@/components/features/transaction/quick-entry-sheet";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils/cn";
import { signOutFromApp } from "@/server/actions/auth.actions";
import { useQuickEntryStore } from "@/stores/quick-entry.store";

interface NavigationItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

interface NavigationUser {
  name: string | null;
  email: string | null;
}

interface AppShellProps {
  user: NavigationUser;
  categories: CreateTransactionCategory[];
  children: React.ReactNode;
}

const desktopItems: NavigationItem[] = [
  { label: "首頁", href: "/dashboard", icon: LayoutDashboard },
  { label: "交易紀錄", href: "/transactions", icon: ListChecks },
  { label: "預算管理", href: "/budgets", icon: WalletCards },
  { label: "分析報表", href: "/reports", icon: ChartNoAxesCombined },
  { label: "分類管理", href: "/settings/categories", icon: Tags },
];

const mobileItems: NavigationItem[] = [
  { label: "首頁", href: "/dashboard", icon: LayoutDashboard },
  { label: "紀錄", href: "/transactions", icon: ListChecks },
  { label: "分析", href: "/reports", icon: ChartNoAxesCombined },
];

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function userInitial(user: NavigationUser): string {
  const source = user.name?.trim() || user.email?.trim() || "W";
  return source.slice(0, 1).toUpperCase();
}

function DesktopSidebar({
  pathname,
  user,
  onQuickEntry,
}: {
  pathname: string;
  user: NavigationUser;
  onQuickEntry: () => void;
}) {
  return (
    <Sidebar
      collapsible="none"
      className="sticky top-0 hidden h-svh w-60 border-r border-sidebar-border md:flex"
    >
      <SidebarHeader className="px-5 py-6">
        <Link
          href="/dashboard"
          className="rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <span className="block text-lg font-bold tracking-tight">
            WalletGuard
          </span>
          <span className="mt-1 block text-xs text-text-assistive">
            清楚掌握每一筆收支
          </span>
        </Link>
        <Button type="button" className="mt-4 w-full" onClick={onQuickEntry}>
          <Plus aria-hidden="true" />
          快速記帳
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-3">
          <SidebarGroupLabel>主要功能</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {desktopItems.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActivePath(pathname, item.href)}
                      className="h-11 rounded-lg px-3"
                    >
                      <Link href={item.href}>
                        <Icon aria-hidden="true" />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground"
          >
            {userInitial(user)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {user.name || "WalletGuard 使用者"}
            </span>
            <span className="block truncate text-xs text-text-assistive">
              個人方案
            </span>
          </span>
        </div>
        <form action={signOutFromApp}>
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start text-muted-foreground"
          >
            <LogOut aria-hidden="true" />
            登出
          </Button>
        </form>
      </SidebarFooter>
    </Sidebar>
  );
}

function MobileLink({
  item,
  pathname,
}: {
  item: NavigationItem;
  pathname: string;
}) {
  const Icon = item.icon;
  const active = isActivePath(pathname, item.href);

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "text-primary"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}

function MobileAccount({
  pathname,
  user,
}: {
  pathname: string;
  user: NavigationUser;
}) {
  const active =
    pathname.startsWith("/settings") || pathname.startsWith("/budgets");

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="開啟我的選單"
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            active
              ? "text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <CircleUserRound className="size-5" aria-hidden="true" />
          <span>我的</span>
        </button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="rounded-t-xl border-t border-border bg-card"
      >
        <SheetHeader className="text-left">
          <SheetTitle>我的</SheetTitle>
          <SheetDescription>管理預算、分類與登入狀態。</SheetDescription>
        </SheetHeader>
        <div className="px-4 pb-4">
          <div className="flex items-center gap-3 border-b border-border-subtle pb-4">
            <span
              aria-hidden="true"
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
            >
              {userInitial(user)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {user.name || "WalletGuard 使用者"}
              </span>
              <span className="block truncate text-xs text-text-assistive">
                {user.email || "個人方案"}
              </span>
            </span>
          </div>
          <nav aria-label="我的功能" className="mt-3 space-y-1">
            <SheetClose asChild>
              <Link
                href="/budgets"
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <WalletCards className="size-5" aria-hidden="true" />
                預算管理
              </Link>
            </SheetClose>
            <SheetClose asChild>
              <Link
                href="/settings/categories"
                className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Tags className="size-5" aria-hidden="true" />
                分類管理
              </Link>
            </SheetClose>
          </nav>
          <form action={signOutFromApp} className="mt-3">
            <Button
              type="submit"
              variant="outline"
              className="w-full justify-start"
            >
              <LogOut aria-hidden="true" />
              登出
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function MobileBottomNavigation({
  pathname,
  user,
  onQuickEntry,
}: {
  pathname: string;
  user: NavigationUser;
  onQuickEntry: () => void;
}) {
  const [home, transactions, reports] = mobileItems;

  if (!home || !transactions || !reports) {
    return null;
  }

  return (
    <nav
      aria-label="行動版主要導覽"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 px-2">
        <MobileLink item={home} pathname={pathname} />
        <MobileLink item={transactions} pathname={pathname} />
        <button
          type="button"
          onClick={onQuickEntry}
          className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Plus className="size-5" aria-hidden="true" />
          </span>
          <span>新增</span>
        </button>
        <MobileLink item={reports} pathname={pathname} />
        <MobileAccount pathname={pathname} user={user} />
      </div>
    </nav>
  );
}

export function AppShell({ user, categories, children }: AppShellProps) {
  const pathname = usePathname();
  const openQuickEntry = useQuickEntryStore((state) => state.open);

  return (
    <SidebarProvider>
      <DesktopSidebar
        pathname={pathname}
        user={user}
        onQuickEntry={openQuickEntry}
      />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>
      <MobileBottomNavigation
        pathname={pathname}
        user={user}
        onQuickEntry={openQuickEntry}
      />
      <QuickEntrySheet categories={categories} />
    </SidebarProvider>
  );
}
