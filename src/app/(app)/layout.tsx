// #region IMPORT
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { getAppEntry } from "@/lib/appEntry";
import { AppWorkspaceProvider } from "@/providers/AppWorkspaceContext";
import type { AppWorkspace } from "@/types/workspace";
// #endregion

// #region INTERFACE
export interface AppLayoutProps {
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const instant = false;

const AppLayout = async ({ children }: AppLayoutProps) => {
  const entry = await getAppEntry();
  if (entry.kind !== "home" && entry.kind !== "demo") redirect(entry.path);

  const workspace: AppWorkspace =
    entry.kind === "home"
      ? {
          mode: "household",
          cacheScope: entry.householdId,
          householdId: entry.householdId,
          householdName: entry.householdName,
          role: entry.role,
          profile: entry.profile,
        }
      : {
          mode: "demo",
          cacheScope: "demo",
          profile: entry.profile,
        };

  return (
    <AppWorkspaceProvider workspace={workspace}>
      <MobileAppShell key={workspace.cacheScope}>{children}</MobileAppShell>
    </AppWorkspaceProvider>
  );
};

export default AppLayout;
// #endregion

// #region STYLES
// #endregion
