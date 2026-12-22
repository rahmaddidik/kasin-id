import { ledgerStore } from "@/data/ledger.mock";
import type { DashboardSummaryResponse, PeriodScope } from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  calculateCategorySummary,
  calculateNetWorth,
  calculatePeriodCashflow,
} from "@/utils/cashflow";
import { canUseMock } from "@/utils/featureAvailability";
import { apiClient } from "./apiClient";
import { notificationService } from "./notification.service";

const PERIOD_LABEL_MAP: Readonly<Record<PeriodScope, string>> = {
  day: "Hari Ini · 20 Nov 2026",
  week: "Minggu Ini · 14–20 Nov 2026",
  month: "Net Cashflow · Nov 2026",
  year: "Cashflow YTD · 2026",
};

export const dashboardService = {
  getSummary: async (
    period: PeriodScope,
    mode: WorkspaceMode = "household",
  ): Promise<DashboardSummaryResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<DashboardSummaryResponse>(
        "/api/v1/dashboard/summary",
        { baseURL: "/", params: { period } },
      );
      return response.data;
    }

    if (canUseMock(mode)) {
      const sorted = [...ledgerStore.transactions].sort((a, b) =>
        b.occurredAt.localeCompare(a.occurredAt),
      );
      const { totalIncome, totalExpense, netCashflow, surplusPercent } =
        calculatePeriodCashflow(sorted, period);
      const categories = calculateCategorySummary(
        sorted,
        ledgerStore.budgetLimits,
      );
      const { unreadCount: unreadNotificationCount } =
        await notificationService.list({ view: "recent" }, mode);

      return {
        period,
        periodLabel: PERIOD_LABEL_MAP[period],
        netCashflow,
        surplusPercent,
        totalIncome,
        totalExpense,
        totalAssets: calculateNetWorth(ledgerStore.accounts),
        aiInsight:
          "Makan & Minuman naik 14% minggu ini. Hemat Rp 250rb agar Saving capai Rp 4jt.",
        categories,
        recentTransactions: sorted.slice(0, 10),
        unreadNotificationCount,
      };
    }

    const response = await apiClient.get<DashboardSummaryResponse>(
      "/dashboard/summary",
      { params: { period, recentLimit: 10 } },
    );
    return response.data;
  },
};
