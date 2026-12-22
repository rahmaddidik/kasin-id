"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
} from "react";
import { PATH } from "@/constants/paths";
import type { AppWorkspace } from "@/types/workspace";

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
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const prevScopeRef = useRef(workspace.cacheScope);

  useEffect(() => {
    const previousScope = prevScopeRef.current;
    if (previousScope !== workspace.cacheScope) {
      void queryClient.cancelQueries({
        queryKey: ["ledger", previousScope],
      });
      queryClient.removeQueries({
        queryKey: ["ledger", previousScope],
      });
      prevScopeRef.current = workspace.cacheScope;
    }
  }, [queryClient, workspace.cacheScope]);

  useEffect(() => {
    if (
      workspace.mode === "household" &&
      session?.authProvider === "google" &&
      session.activeHouseholdId &&
      session.activeHouseholdId !== workspace.householdId
    ) {
      void queryClient.cancelQueries();
      queryClient.clear();
      window.location.replace(PATH.home);
    }
  }, [queryClient, session, workspace.mode, workspace.householdId]);

  return (
    <AppWorkspaceContext.Provider value={workspace}>
      {children}
    </AppWorkspaceContext.Provider>
  );
};

export const useAppWorkspace = (): AppWorkspace =>
  useContext(AppWorkspaceContext);
