import { ledgerStore } from "@/data/ledger.mock";
import type { DashboardInsightResponse } from "@/types/dashboardInsight";
import type { PeriodScope } from "@/types/domain";
import {
  calculateCategorySummary,
  calculatePeriodCashflow,
  filterTransactionsByPeriod,
} from "@/utils/cashflow";
import {
  buildInsightCandidates,
  summarizeInsightSpending,
} from "@/utils/dashboardInsight";
import {
  addDays,
  addMonths,
  formatIsoDate,
  getReferenceNow,
} from "@/utils/dateFormat";

export function getDemoDashboardInsight(
  period: PeriodScope,
): DashboardInsightResponse {
  const now = getReferenceNow();
  const previousDate =
    period === "day"
      ? addDays(now, -1)
      : period === "week"
        ? addDays(now, -7)
        : addMonths(now, period === "month" ? -1 : -12);
  const current = filterTransactionsByPeriod(
    ledgerStore.transactions,
    period,
    now,
  );
  const previous = filterTransactionsByPeriod(
    ledgerStore.transactions,
    period,
    previousDate,
  ).filter((tx) => new Date(tx.occurredAt) <= previousDate);
  const cashflow = calculatePeriodCashflow(
    ledgerStore.transactions,
    period,
    now,
  );
  const candidate = buildInsightCandidates({
    period,
    income: cashflow.totalIncome,
    expense: cashflow.totalExpense,
    count: current.length,
    categories: calculateCategorySummary(
      ledgerStore.transactions,
      ledgerStore.budgetLimits,
      now,
    ),
    plannerGap: ledgerStore.planners.reduce(
      (sum, planner) =>
        sum + Math.max(planner.targetAmount - planner.currentAmount, 0),
      0,
    ),
    spending: summarizeInsightSpending([
      ...current
        .filter((tx) => tx.type === "expense")
        .map((tx) => ({
          categoryGroup: tx.categoryGroup,
          subCategory: tx.subCategory,
          current: tx.amount,
          previous: 0,
        })),
      ...previous
        .filter((tx) => tx.type === "expense")
        .map((tx) => ({
          categoryGroup: tx.categoryGroup,
          subCategory: tx.subCategory,
          current: 0,
          previous: tx.amount,
        })),
    ]),
  })[0];
  return {
    insight: candidate.messages[0],
    privateInsight: candidate.privateMessage,
    engine: "smart-local",
    href: candidate.href,
    period,
    periodKey: formatIsoDate(now),
    fingerprint: JSON.stringify(candidate),
    generatedAt: null,
    canGenerate: false,
    retryAt: null,
  };
}
