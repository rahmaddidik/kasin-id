import { ChartColumn, ChartPie, House, Landmark } from "lucide-react";
import { PATH } from "@/constants/paths";
import type { NavItem } from "@/types/navigation";

export const BOTTOM_NAV_ITEMS: readonly NavItem[] = [
  { key: "home", label: "Home", href: PATH.home, icon: House },
  {
    key: "analytics",
    label: "Analytics",
    href: PATH.analytics,
    icon: ChartColumn,
  },
  { key: "budget", label: "Budget", href: PATH.budget, icon: ChartPie },
  { key: "assets", label: "Asset", href: PATH.assets, icon: Landmark },
];
