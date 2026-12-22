import { useQuery } from "@tanstack/react-query";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { dashboardService } from "@/services/dashboard.service";
import type { PeriodScope } from "@/types/domain";
import { dashboardKeys } from "./queryKeys";

export { dashboardKeys };

export const useDashboardQuery = (period: PeriodScope) => {
  const { mode, cacheScope } = useAppWorkspace();

  return useQuery({
    queryKey: dashboardKeys.summary(cacheScope, period),
    queryFn: () => dashboardService.getSummary(period, mode),
    enabled: cacheScope !== "unscoped",
    placeholderData: (previous) => previous,
  });
};
