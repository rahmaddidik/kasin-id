import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";

export const usePrefetchMainPages = (ready: boolean) => {
  const queryClient = useQueryClient();
  const { mode, cacheScope } = useAppWorkspace();

  useEffect(() => {
    if (!ready || cacheScope === "unscoped") return;

    let stopped = false;
    const workspace = { mode, cacheScope };
    const canPrefetch = () =>
      !stopped && navigator.onLine && document.visibilityState === "visible";

    const prefetch = async () => {
      if (!canPrefetch()) return;
      const { analyticsReportOptions } = await import("./useAnalytics");
      const analytics = analyticsReportOptions(workspace, "month", 0);
      if (canPrefetch() && !queryClient.getQueryData(analytics.queryKey)) {
        await queryClient.prefetchQuery(analytics);
      }

      if (!canPrefetch()) return;
      const { monthlyBudgetOptions } = await import("./useBudget");
      const budget = monthlyBudgetOptions(workspace);
      if (canPrefetch() && !queryClient.getQueryData(budget.queryKey)) {
        await queryClient.prefetchQuery(budget);
      }

      if (!canPrefetch()) return;
      const { assetOverviewOptions } = await import("./useAssets");
      const assets = assetOverviewOptions(workspace);
      if (canPrefetch() && !queryClient.getQueryData(assets.queryKey)) {
        await queryClient.prefetchQuery(assets);
      }
    };

    const timer = window.setTimeout(() => {
      void prefetch().catch(() => undefined);
    }, 300);

    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [ready, mode, cacheScope, queryClient]);
};
