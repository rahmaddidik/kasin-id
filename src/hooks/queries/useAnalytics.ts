import { useQuery } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { analyticsService } from "@/services/analytics.service";
import type { PeriodScope } from "@/types/domain";
import { analyticsKeys } from "./queryKeys";

export { analyticsKeys };

export const useAnalyticsReportQuery = (
  period: PeriodScope,
  offset: number,
) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: analyticsKeys.report(cacheScope, period, offset),
    queryFn: () => analyticsService.getReport(period, offset, mode),
    placeholderData: (previous) => previous,
    enabled: cacheScope !== "unscoped",
  });
};
