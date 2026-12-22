"use client";

import { dehydrate, hydrate, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useEffect, useState } from "react";
import { PATH } from "@/constants/paths";
import {
  QUERY_CACHE_MAX_AGE,
  WORKSPACE_TRANSITION_KEY,
} from "@/constants/workspace";
import { ledgerScopeKey } from "@/hooks/queries/queryKeys";
import {
  clearPersistedQueryCache,
  getQueryCacheGeneration,
  readQueryCache,
  writeQueryCache,
} from "@/lib/queryCacheStorage";
import { bindWorkspaceRequest } from "@/lib/workspaceRequest";
import { createQueryClient } from "@/providers/QueryProvider";
import type { AppWorkspace } from "@/types/workspace";
import { isUnavailableQueryData } from "@/utils/queryError";
import { workspaceIdentity } from "@/utils/workspaceIdentity";

interface WorkspaceQueryProviderProps {
  workspace: AppWorkspace;
  children: ReactNode;
}

export const WorkspaceQueryProvider = ({
  workspace,
  children,
}: WorkspaceQueryProviderProps) => {
  const [client] = useState(createQueryClient);
  const { userId, cacheScope, role } = workspace;
  const identity = workspaceIdentity(userId, cacheScope, role);
  const storageKey = identity
    ? JSON.stringify([1, userId, cacheScope, role])
    : null;
  const [restored, setRestored] = useState(!storageKey);
  const [invalidated, setInvalidated] = useState(false);

  useEffect(() => {
    if (!storageKey || !identity) return;
    const generation = getQueryCacheGeneration();
    let persistTimer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    let invalidating = false;
    const unbind = bindWorkspaceRequest(identity, () => {
      if (
        !active ||
        invalidating ||
        client.isMutating({ mutationKey: WORKSPACE_TRANSITION_KEY })
      )
        return;
      invalidating = true;
      clearTimeout(persistTimer);
      persistTimer = undefined;
      setInvalidated(true);
      void client.cancelQueries().then(async () => {
        client.clear();
        await clearPersistedQueryCache();
        window.location.replace(PATH.home);
      });
    });
    let unsubscribe: (() => void) | undefined;
    const queryKey = ledgerScopeKey(cacheScope);
    const cutoff = () => Date.now() - QUERY_CACHE_MAX_AGE;
    const restore = async () => {
      try {
        const state = await readQueryCache(storageKey);
        if (!active) return;
        if (state) {
          hydrate(client, {
            mutations: [],
            queries: state.queries.filter(
              (query) =>
                query.queryKey[0] === queryKey[0] &&
                query.queryKey[1] === queryKey[1] &&
                query.queryKey[2] !== "invitations" &&
                query.state.status === "success" &&
                query.state.dataUpdatedAt >= cutoff(),
            ),
          });
          await client.invalidateQueries({ queryKey, refetchType: "none" });
        }
      } catch {
        if (!active) return;
      }
      if (!active) return;
      unsubscribe = client.getQueryCache().subscribe((event) => {
        if (
          invalidating ||
          client.isMutating({ mutationKey: WORKSPACE_TRANSITION_KEY }) ||
          (event.type !== "removed" &&
            !(
              event.type === "updated" &&
              (event.action.type === "success" || event.action.type === "error")
            ))
        )
          return;
        if (
          event.type === "updated" &&
          event.action.type === "error" &&
          isUnavailableQueryData(event.query.state.error)
        ) {
          persist();
          return;
        }
        clearTimeout(persistTimer);
        persistTimer = setTimeout(persist, 200);
      });
      setRestored(true);
    };
    const persist = () => {
      clearTimeout(persistTimer);
      persistTimer = undefined;
      if (
        invalidating ||
        client.isMutating({ mutationKey: WORKSPACE_TRANSITION_KEY }) ||
        generation !== getQueryCacheGeneration()
      )
        return;
      const state = dehydrate(client, {
        shouldDehydrateMutation: () => false,
        shouldDehydrateQuery: (query) =>
          query.queryKey[0] === queryKey[0] &&
          query.queryKey[1] === queryKey[1] &&
          query.queryKey[2] !== "invitations" &&
          query.state.data !== undefined &&
          !isUnavailableQueryData(query.state.error) &&
          query.state.dataUpdatedAt >= cutoff(),
      });
      state.queries = state.queries.map((query) => ({
        ...query,
        state: {
          ...query.state,
          status: "success",
          error: null,
          fetchStatus: "idle",
        },
      }));
      void writeQueryCache(storageKey, state, generation).catch(
        () => undefined,
      );
    };
    const flushPending = () => {
      if (persistTimer !== undefined) persist();
    };
    const flushOnHidden = () => {
      if (document.visibilityState === "hidden") flushPending();
    };
    window.addEventListener("pagehide", flushPending);
    document.addEventListener("visibilitychange", flushOnHidden);
    void restore();
    return () => {
      flushPending();
      window.removeEventListener("pagehide", flushPending);
      document.removeEventListener("visibilitychange", flushOnHidden);
      active = false;
      unsubscribe?.();
      unbind();
    };
  }, [client, storageKey, cacheScope, identity]);

  return (
    <QueryClientProvider client={client}>
      {restored && !invalidated ? children : null}
    </QueryClientProvider>
  );
};
