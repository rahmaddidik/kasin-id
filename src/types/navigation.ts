import type { LucideIcon } from "lucide-react";

export interface NavItem {
  key: "home" | "analytics" | "budget" | "assets";
  label: string;
  href: string;
  icon: LucideIcon;
}
