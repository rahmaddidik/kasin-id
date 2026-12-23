import { getDemoDashboardInsight } from "@/data/dashboardInsight.mock";
import type { DashboardInsightResponse } from "@/types/dashboardInsight";
import type { PeriodScope } from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  canUseMock,
  FeatureUnavailableError,
} from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";

const endpoint = "/api/v1/ai/dashboard-insight";

export const dashboardInsightService = {
  async get(period: PeriodScope, mode: WorkspaceMode, signal?: AbortSignal) {
    if (canUseMock(mode)) return getDemoDashboardInsight(period);
    if (mode !== "household") throw new FeatureUnavailableError();
    const response = await apiClient.get<DashboardInsightResponse>(endpoint, {
      baseURL: "/",
      params: { period },
      signal,
    });
    return response.data;
  },

  async generate(period: PeriodScope) {
    const response = await apiClient.post<DashboardInsightResponse>(
      endpoint,
      { period },
      { baseURL: "/", timeout: 65_000 },
    );
    return response.data;
  },
};
