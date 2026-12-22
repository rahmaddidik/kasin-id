"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { MotionConfig } from "motion/react";
import type { Session } from "next-auth";
import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { QueryProvider } from "@/providers/QueryProvider";
import { SnackbarProvider } from "@/providers/SnackbarProvider";
import { theme } from "./theme";

export interface ThemeRegistryProps {
  children: ReactNode;
  session?: Session | null;
}

export const ThemeRegistry = ({ children, session }: ThemeRegistryProps) => (
  <QueryProvider>
    <AppRouterCacheProvider options={{ key: "mui", enableCssLayer: true }}>
      <ThemeProvider theme={theme} defaultMode="light">
        <CssBaseline />
        <MotionConfig reducedMotion="user">
          <SnackbarProvider>
            <Suspense fallback={null}>
              <SessionProvider session={session}>{children}</SessionProvider>
            </Suspense>
          </SnackbarProvider>
        </MotionConfig>
      </ThemeProvider>
    </AppRouterCacheProvider>
  </QueryProvider>
);
