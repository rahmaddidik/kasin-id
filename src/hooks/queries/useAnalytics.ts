import { queryOptions, useQuery } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { analyticsService } from "@/services/analytics.service";
import type { PeriodScope } from "@/types/domain";
import type { AppWorkspace } from "@/types/workspace";
import { analyticsKeys } from "./queryKeys";

export { analyticsKeys };

export const analyticsReportOptions = (
  { mode, cacheScope }: AppWorkspace,
  period: PeriodScope,
  offset: number,
) =>
  queryOptions({
    queryKey: analyticsKeys.report(cacheScope, period, offset),
    queryFn: ({ signal }) =>
      analyticsService.getReport(period, offset, mode, signal),
    placeholderData: (previous) => previous,
    enabled: cacheScope !== "unscoped",
  });

export const useAnalyticsReportQuery = (
  period: PeriodScope,
  offset: number,
) => {
  const workspace = useAppWorkspace();
  return useQuery(analyticsReportOptions(workspace, period, offset));
};
