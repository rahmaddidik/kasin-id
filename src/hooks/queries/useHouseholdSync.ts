import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { ledgerScopeKey } from "@/hooks/queries/queryKeys";
import { notifyWorkspaceChanged } from "@/lib/workspaceRequest";
import type { AppWorkspace } from "@/types/workspace";
import { workspaceIdentity } from "@/utils/workspaceIdentity";

export const useHouseholdSync = ({
  mode,
  cacheScope,
  userId,
  role,
  revision,
}: AppWorkspace) => {
  const client = useQueryClient();
  const revisionRef = useRef(revision);
  revisionRef.current = revision;

  useEffect(() => {
    const identity = workspaceIdentity(userId, cacheScope, role);
    if (mode !== "household" || !identity) return;
    const queryKey = ledgerScopeKey(cacheScope);
    let lastRevision = revisionRef.current;
    let source: EventSource | undefined;
    let fallback: ReturnType<typeof setInterval> | undefined;
    const refresh = () => {
      void client
        .cancelQueries({ queryKey })
        .then(() => client.invalidateQueries({ queryKey }));
    };
    const stopFallback = () => {
      clearInterval(fallback);
      fallback = undefined;
    };
    const startFallback = () => {
      if (fallback === undefined) {
        fallback = setInterval(() => {
          refresh();
          connect();
        }, 30_000);
      }
    };
    const disconnect = () => {
      source?.close();
      source = undefined;
      stopFallback();
    };
    const connect = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) {
        disconnect();
        return;
      }
      if (source) return;
      if (typeof EventSource === "undefined") {
        startFallback();
        return;
      }
      const params = new URLSearchParams({
        household: cacheScope,
        workspace: identity,
      });
      if (lastRevision !== undefined) params.set("revision", lastRevision);
      source = new EventSource(`/api/v1/sync?${params}`);
      source.addEventListener("ledger-changed", (event: MessageEvent) => {
        if (event.lastEventId) lastRevision = event.lastEventId;
        stopFallback();
        refresh();
      });
      source.addEventListener("sync-ready", (event: MessageEvent) => {
        if (lastRevision === undefined) refresh();
        if (event.lastEventId) lastRevision = event.lastEventId;
        stopFallback();
      });
      source.addEventListener("sync-unavailable", startFallback);
      source.addEventListener("access-changed", () => {
        disconnect();
        notifyWorkspaceChanged(identity);
      });
      source.onerror = () => {
        startFallback();
        if (source?.readyState === EventSource.CLOSED) {
          source = undefined;
        }
      };
    };
    connect();
    document.addEventListener("visibilitychange", connect);
    window.addEventListener("online", connect);
    window.addEventListener("offline", connect);
    return () => {
      disconnect();
      document.removeEventListener("visibilitychange", connect);
      window.removeEventListener("online", connect);
      window.removeEventListener("offline", connect);
    };
  }, [client, mode, cacheScope, userId, role]);
};
