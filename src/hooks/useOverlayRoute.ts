"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { GLOBAL_SHEET, OVERLAY_PARAM } from "@/constants/overlays";

export const useOverlayRoute = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const open = useCallback(
    (params: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(params)) {
        next.set(key, value);
      }
      router.push(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const replace = useCallback(
    (params: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(params)) {
        if (value === null) {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  const close = useCallback(() => router.back(), [router]);

  const openQuickInput = useCallback(
    (mode: "voice" | "scan" | "manual" = "voice") => {
      open({
        [OVERLAY_PARAM.sheet]: GLOBAL_SHEET.quickInput,
        [OVERLAY_PARAM.mode]: mode,
      });
    },
    [open],
  );

  return { open, replace, close, openQuickInput, searchParams };
};
