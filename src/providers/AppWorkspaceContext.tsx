"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { createContext, type ReactNode, useContext, useEffect } from "react";
import { WORKSPACE_TRANSITION_KEY } from "@/constants/workspace";
import { useHouseholdSync } from "@/hooks/queries/useHouseholdSync";
import { notifyWorkspaceChanged } from "@/lib/workspaceRequest";
import type { AppWorkspace } from "@/types/workspace";
import { workspaceIdentity } from "@/utils/workspaceIdentity";

const DEFAULT_WORKSPACE: AppWorkspace = {
  mode: "household",
  cacheScope: "unscoped",
};

const AppWorkspaceContext = createContext<AppWorkspace>(DEFAULT_WORKSPACE);

export interface AppWorkspaceProviderProps {
  workspace: AppWorkspace;
  children: ReactNode;
}

export const AppWorkspaceProvider = ({
  workspace,
  children,
}: AppWorkspaceProviderProps) => {
  const { data: session, status } = useSession();
  const transitioning =
    useIsMutating({ mutationKey: WORKSPACE_TRANSITION_KEY }) > 0;
  const sessionMismatch =
    workspace.mode === "household" &&
    (status === "unauthenticated" ||
      (status === "authenticated" &&
        (session?.user?.id !== workspace.userId ||
          session?.activeHouseholdId !== workspace.sessionHouseholdId)));
  const identity = workspaceIdentity(
    workspace.userId,
    workspace.householdId,
    workspace.role,
  );
  useHouseholdSync(
    sessionMismatch || transitioning ? DEFAULT_WORKSPACE : workspace,
  );

  useEffect(() => {
    if (sessionMismatch && !transitioning && identity)
      notifyWorkspaceChanged(identity);
  }, [identity, sessionMismatch, transitioning]);

  if (sessionMismatch) return null;

  return (
    <AppWorkspaceContext.Provider value={workspace}>
      {children}
    </AppWorkspaceContext.Provider>
  );
};

export const useAppWorkspace = (): AppWorkspace =>
  useContext(AppWorkspaceContext);
