// #region IMPORT
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { getAppEntry } from "@/lib/appEntry";
import { chatEnabled } from "@/lib/chatAccess";
import { getDatabase } from "@/lib/db";
import { AppWorkspaceProvider } from "@/providers/AppWorkspaceContext";
import { WorkspaceQueryProvider } from "@/providers/WorkspaceQueryProvider";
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

  const revision =
    entry.kind === "home"
      ? await getDatabase()
          .query<{ revision: string }>(
            "SELECT COALESCE((SELECT revision FROM household_sync_revisions WHERE household_id = $1), 0)::text AS revision",
            [entry.householdId],
          )
          .then((result) => result.rows[0]?.revision)
          .catch(() => undefined)
      : undefined;

  const workspace: AppWorkspace =
    entry.kind === "home"
      ? {
          mode: "household",
          chatEnabled,
          cacheScope: entry.householdId,
          householdId: entry.householdId,
          userId: entry.userId,
          sessionHouseholdId: entry.sessionHouseholdId,
          householdName: entry.householdName,
          role: entry.role,
          revision,
          profile: entry.profile,
        }
      : {
          mode: "demo",
          cacheScope: "demo",
          profile: entry.profile,
        };

  return (
    <WorkspaceQueryProvider
      key={JSON.stringify([
        workspace.userId,
        workspace.cacheScope,
        workspace.role,
      ])}
      workspace={workspace}
    >
      <AppWorkspaceProvider workspace={workspace}>
        <MobileAppShell>{children}</MobileAppShell>
      </AppWorkspaceProvider>
    </WorkspaceQueryProvider>
  );
};

export default AppLayout;
// #endregion

// #region STYLES
// #endregion
