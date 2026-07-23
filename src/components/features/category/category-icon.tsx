import {
  BriefcaseBusiness,
  Bus,
  CircleDollarSign,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  MoreHorizontal,
  Popcorn,
  ShoppingBag,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";

export const CATEGORY_ICONS = [
  "wallet",
  "utensils",
  "bus",
  "shopping-bag",
  "house",
  "popcorn",
  "heart-pulse",
  "graduation-cap",
  "gift",
  "briefcase",
  "circle-dollar",
  "landmark",
  "more",
] as const;

const iconComponents: Record<string, LucideIcon> = {
  wallet: Wallet,
  utensils: Utensils,
  bus: Bus,
  "shopping-bag": ShoppingBag,
  house: House,
  popcorn: Popcorn,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  gift: Gift,
  briefcase: BriefcaseBusiness,
  "circle-dollar": CircleDollarSign,
  landmark: Landmark,
  more: MoreHorizontal,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon =
    iconComponents[name] ?? Wallet;
  return <Icon className={cn("size-5", className)} aria-hidden="true" />;
}
