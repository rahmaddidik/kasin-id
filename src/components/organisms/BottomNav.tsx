"use client";

// #region IMPORT
import BottomNavigation from "@mui/material/BottomNavigation";
import BottomNavigationAction from "@mui/material/BottomNavigationAction";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { BOTTOM_NAV_ITEMS } from "@/constants/navigation";
import { useShellHeader } from "@/providers/ShellHeaderContext";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const BottomNav = () => {
  const pathname = usePathname();
  const shellHeader = useShellHeader();

  const activeItem = BOTTOM_NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return (
    <BottomNavigation
      component="nav"
      aria-label="Navigasi utama"
      value={activeItem?.key ?? false}
    >
      {BOTTOM_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeItem?.key === item.key;

        const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
          if (isActive) {
            event.preventDefault();
            shellHeader?.scrollToTop();
          }
        };

        return (
          <BottomNavigationAction
            key={item.key}
            value={item.key}
            label={item.label}
            icon={<Icon size={20} strokeWidth={isActive ? 2.2 : 1.8} />}
            aria-current={isActive ? "page" : undefined}
            component={Link}
            href={item.href}
            onClick={handleClick}
          />
        );
      })}
    </BottomNavigation>
  );
};
// #endregion

// #region STYLES
// #endregion
