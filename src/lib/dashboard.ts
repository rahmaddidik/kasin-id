import "server-only";
import { queryDashboardSummary } from "@/lib/dashboardQuery";
import { getDatabase } from "@/lib/db";
import { refreshNotifications } from "@/lib/notificationsLedger";
import type { DashboardSummaryResponse, PeriodScope } from "@/types/domain";

export async function readDashboardSummary(
  householdId: string,
  userId: string,
  period: PeriodScope,
): Promise<DashboardSummaryResponse> {
  const pool = getDatabase();
  await refreshNotifications(pool, householdId, userId);
  return queryDashboardSummary(pool, householdId, userId, period);
}
