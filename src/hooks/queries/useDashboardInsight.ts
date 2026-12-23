import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { dashboardInsightService } from "@/services/dashboardInsight.service";
import type { PeriodScope } from "@/types/domain";
import { dashboardKeys } from "./queryKeys";

export function useDashboardInsight(period: PeriodScope) {
  const { mode, cacheScope } = useAppWorkspace();
  const client = useQueryClient();
  const queryKey = dashboardKeys.insight(cacheScope, period);
  const insight = useQuery({
    queryKey,
    queryFn: ({ signal }) => dashboardInsightService.get(period, mode, signal),
    enabled: cacheScope !== "unscoped",
    refetchInterval: mode === "household" ? 60_000 : false,
  });
  const { mutate, isPending } = useMutation({
    mutationFn: ({
      period: requestedPeriod,
    }: {
      period: PeriodScope;
      scope: string;
    }) => dashboardInsightService.generate(requestedPeriod),
    onSettled: (_result, _error, request) => {
      void client.invalidateQueries({
        queryKey: dashboardKeys.insight(request.scope, request.period),
        exact: true,
      });
    },
  });
  const attempted = useRef<{ key: string; time: number } | null>(null);

  useEffect(() => {
    if (
      mode !== "household" ||
      !insight.isFetchedAfterMount ||
      insight.isFetching ||
      insight.isError ||
      !insight.data?.canGenerate ||
      isPending
    )
      return;
    const key = JSON.stringify([
      cacheScope,
      period,
      insight.data.periodKey,
      insight.data.fingerprint,
    ]);
    if (
      attempted.current?.key === key &&
      Date.now() - attempted.current.time < 60_000
    )
      return;
    attempted.current = { key, time: Date.now() };
    mutate({ period, scope: cacheScope });
  }, [
    mode,
    cacheScope,
    period,
    insight.data,
    insight.isFetchedAfterMount,
    insight.isFetching,
    insight.isError,
    isPending,
    mutate,
  ]);

  useEffect(() => {
    if (insight.data && !insight.data.canGenerate && !isPending) {
      attempted.current = null;
    }
  }, [insight.data, isPending]);

  return insight;
}
