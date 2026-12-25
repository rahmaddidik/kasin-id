import {
  DAY_CURRENT_REPORT,
  DAY_PREV_REPORT,
  YEAR_PREV_REPORT,
} from "@/data/analyticsDayYear.mock";
import {
  OCTOBER_PRESET_REPORT,
  WEEK_CURRENT_REPORT,
  WEEK_PREV_REPORT,
} from "@/data/analyticsPresets.mock";
import { ledgerStore } from "@/data/ledger.mock";
import type {
  AnalyticsComparisonRow,
  AnalyticsPoint,
  AnalyticsReportResponse,
  PeriodScope,
} from "@/types/domain";
import type { WorkspaceMode } from "@/types/workspace";
import {
  calculateCategorySummary,
  calculatePeriodCashflow,
  filterTransactionsByPeriod,
} from "@/utils/cashflow";
import { formatIsoDate, getReferenceNow } from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { apiClient } from "./apiClient";

const BASE_NOV_INCOME = 22_500_000;
const BASE_NOV_EXPENSE = 13_300_000;

const buildLiveSummary = (period: "month" | "year") => {
  const now = getReferenceNow();
  const date = formatIsoDate(now);
  const transactions = filterTransactionsByPeriod(
    ledgerStore.transactions,
    period,
    now,
  );
  const start =
    period === "month" ? `${date.slice(0, 7)}-01` : `${date.slice(0, 4)}-01-01`;
  return {
    incomeCount: transactions.filter((tx) => tx.type === "income").length,
    expenseCount: transactions.filter((tx) => tx.type === "expense").length,
    elapsedDays:
      Math.round((Date.parse(date) - Date.parse(start)) / 86_400_000) + 1,
  };
};

const buildMonthReport = (offset: number): AnalyticsReportResponse => {
  if (offset < 0) return OCTOBER_PRESET_REPORT;

  const live = calculatePeriodCashflow(ledgerStore.transactions, "month");
  const categories = calculateCategorySummary(
    ledgerStore.transactions,
    ledgerStore.budgetLimits,
    undefined,
    { includePlannerExpenses: true },
  );
  const incomeDelta = live.totalIncome - BASE_NOV_INCOME;
  const expenseDelta = live.totalExpense - BASE_NOV_EXPENSE;
  const netDeltaFromBase =
    live.netCashflow - (BASE_NOV_INCOME - BASE_NOV_EXPENSE);

  const nonSavingTotal = categories
    .filter((c) => c.key !== "saving")
    .reduce((sum, c) => sum + c.spent, 0);

  const deltaByKey: Record<string, { label: string; positive: boolean }> = {
    operasional: { label: "-5%", positive: true },
    cicilan: { label: "0%", positive: true },
    pendidikan: { label: "+2%", positive: false },
    saving: { label: "+12%", positive: true },
  };

  const categoryComparisons: AnalyticsComparisonRow[] = categories.map(
    (cat) => {
      const share =
        cat.key !== "saving" && nonSavingTotal > 0
          ? `${Math.round((cat.spent / nonSavingTotal) * 100)}%`
          : undefined;
      const baseDelta = deltaByKey[cat.key] ?? { label: "0%", positive: true };
      return {
        key: cat.key,
        label: cat.key === "saving" ? "Saving (Tabungan)" : cat.label,
        shareLabel: share,
        amountLabel: formatRupiah(cat.spent, { compact: true }),
        deltaLabel: baseDelta.label,
        colorKey: cat.key,
        isPositive: baseDelta.positive,
      };
    },
  );

  const vsOctDiff = live.netCashflow - 8_200_000;
  const points: AnalyticsPoint[] = [
    {
      label: "1 Nov",
      current: 1_500_000,
      baseline: 1_100_000,
      income: 0,
      expense: 0,
    },
    {
      label: "7",
      current: 5_600_000,
      baseline: 4_800_000,
      income: 0,
      expense: 0,
    },
    {
      label: "14",
      current: 7_300_000,
      baseline: 6_100_000,
      income: 0,
      expense: 0,
    },
    {
      label: "20",
      current: live.netCashflow,
      baseline: 8_200_000,
      income: 0,
      expense: 0,
      isCurrentCheckpoint: true,
    },
    { label: "30", current: null, baseline: 7_400_000, income: 0, expense: 0 },
  ];

  const barPoints: AnalyticsPoint[] = [
    {
      label: "1–7 Nov",
      current: null,
      baseline: null,
      income: 14_500_000,
      expense: 8_800_000,
    },
    {
      label: "8–14",
      current: null,
      baseline: null,
      income: 4_200_000,
      expense: 2_600_000,
    },
    {
      label: "15–20",
      current: null,
      baseline: null,
      income: Math.max(3_800_000 + incomeDelta, 0),
      expense: Math.max(1_900_000 + expenseDelta, 0),
      isCurrentCheckpoint: true,
    },
    {
      label: "21–30 Est",
      current: null,
      baseline: null,
      income: 2_000_000,
      expense: 2_100_000,
      forecast: true,
    },
  ];

  const savingRatio =
    live.totalIncome > 0
      ? ((categories.find((c) => c.key === "saving")?.spent ?? 0) /
          live.totalIncome) *
        100
      : 0;
  const computedScore = Math.max(
    55,
    Math.min(
      98,
      Math.round(74 + live.surplusPercent * 0.25 + savingRatio * 0.2),
    ),
  );

  return {
    period: "month",
    periodTitle: "November 2026",
    comparisonSubtitle: "vs Oktober 2026",
    canGoPrev: true,
    canGoNext: false,
    totalIncome: live.totalIncome,
    totalExpense: live.totalExpense,
    netCashflow: live.netCashflow,
    incomeDeltaLabel: "+4.2% vs Okt",
    expenseDeltaLabel: netDeltaFromBase >= 0 ? "-6.8% hemat" : "+2.1% naik",
    expenseDeltaPositive: netDeltaFromBase >= 0,
    cashflowDeltaLabel: live.netCashflow >= 0 ? "+18.5% vs Okt" : "Defisit",
    chartTitle: "Tren Net Cashflow",
    chartDeltaPill: `${formatRupiah(vsOctDiff, { compact: true, signed: true })} vs Okt`,
    chartDeltaPositive: vsOctDiff >= 0,
    currentLegendLabel: "Nov 2026",
    baselineLegendLabel: "Okt 2026",
    points,
    barPoints,
    comparisonSectionTitle: "Perbandingan Kategori Group (vs Okt)",
    categoryComparisons,
    healthTitle: `Skor Cashflow: ${computedScore}/100`,
    healthBadgeLabel:
      live.netCashflow >= 0 ? "Sehat & Surplus" : "Perlu Penghematan",
    healthBadgePositive: live.netCashflow >= 0,
    healthDescription:
      live.netCashflow >= 0
        ? "Surplus naik Rp 1jt vs Okt. Pindahkan Rp 750rb ke Bibit untuk percepat Dana Darurat."
        : "Pengeluaran melampaui target bulan ini. Tinjau ulang pos Operasional non-rutin.",
    cashflowSummary: buildLiveSummary("month"),
    txCount: ledgerStore.transactions.filter((tx) =>
      tx.occurredAt.startsWith("2026-11"),
    ).length,
  };
};

const buildYearReport = (offset: number): AnalyticsReportResponse => {
  if (offset < 0) return YEAR_PREV_REPORT;

  const liveYear = calculatePeriodCashflow(ledgerStore.transactions, "year");
  const points: AnalyticsPoint[] = [
    {
      label: "Jan",
      current: 7_200_000,
      baseline: 5_800_000,
      income: 40_000_000,
      expense: 25_000_000,
    },
    {
      label: "Mar",
      current: 19_800_000,
      baseline: 17_200_000,
      income: 42_500_000,
      expense: 26_000_000,
    },
    {
      label: "Mei",
      current: 33_100_000,
      baseline: 28_400_000,
      income: 43_000_000,
      expense: 27_500_000,
    },
    {
      label: "Jul",
      current: 46_200_000,
      baseline: 40_100_000,
      income: 44_000_000,
      expense: 28_500_000,
    },
    {
      label: "Sep",
      current: 61_400_000,
      baseline: 52_300_000,
      income: 44_500_000,
      expense: 29_000_000,
    },
    {
      label: "Nov",
      current: liveYear.netCashflow,
      baseline: 67_500_000,
      income: 44_500_000,
      expense: 18_500_000,
      isCurrentCheckpoint: true,
    },
  ];

  return {
    period: "year",
    periodTitle: "Tahun 2026 (Jan–Nov)",
    comparisonSubtitle: "vs 2025 (YoY)",
    canGoPrev: true,
    canGoNext: false,
    totalIncome: liveYear.totalIncome,
    totalExpense: liveYear.totalExpense,
    netCashflow: liveYear.netCashflow,
    incomeDeltaLabel: "+14.2% YoY",
    expenseDeltaLabel: "+8.1% YoY",
    expenseDeltaPositive: false,
    cashflowDeltaLabel: "+24.4% YoY",
    chartTitle: "Cashflow YTD 2026",
    chartDeltaPill: "+Rp 16,5jt YoY",
    chartDeltaPositive: true,
    currentLegendLabel: "2026 (YTD)",
    baselineLegendLabel: "2025 (YoY)",
    points,
    barPoints: points,
    comparisonSectionTitle: "Ringkasan Pengeluaran 2026 (YTD)",
    categoryComparisons: [
      {
        key: "operasional",
        label: "Operasional",
        shareLabel: "48%",
        amountLabel: "Rp 74,2jt",
        deltaLabel: "+4% YoY",
        colorKey: "operasional",
        isPositive: true,
      },
      {
        key: "cicilan",
        label: "Cicilan",
        shareLabel: "36%",
        amountLabel: "Rp 52,8jt",
        deltaLabel: "0% YoY",
        colorKey: "cicilan",
        isPositive: true,
      },
      {
        key: "pendidikan",
        label: "Pendidikan",
        shareLabel: "16%",
        amountLabel: "Rp 27,5jt",
        deltaLabel: "+6% YoY",
        colorKey: "pendidikan",
        isPositive: false,
      },
      {
        key: "saving",
        label: "Saving (Tabungan)",
        amountLabel: "Rp 38,4jt",
        deltaLabel: "+28% YoY",
        colorKey: "saving",
        isPositive: true,
      },
    ],
    healthTitle: "Skor Tahunan: 89/100",
    healthBadgeLabel: "Sangat Sehat",
    healthBadgePositive: true,
    healthDescription:
      "Akumulasi surplus YTD Rp 84jt (+24% YoY). Pertumbuhan tabungan konsisten meningkat sejak kuartal 3.",
    cashflowSummary: buildLiveSummary("year"),
    txCount: 184,
  };
};

export const analyticsService = {
  getReport: async (
    period: PeriodScope,
    offset = 0,
    mode: WorkspaceMode = "household",
    signal?: AbortSignal,
  ): Promise<AnalyticsReportResponse> => {
    if (mode === "household") {
      const response = await apiClient.get<AnalyticsReportResponse>(
        "/api/v1/analytics",
        {
          baseURL: "/",
          params: { period, offset },
          signal,
        },
      );
      return response.data;
    }
    if (canUseMock(mode)) {
      switch (period) {
        case "day":
          return offset < 0 ? DAY_PREV_REPORT : DAY_CURRENT_REPORT;
        case "week":
          return offset < 0 ? WEEK_PREV_REPORT : WEEK_CURRENT_REPORT;
        case "year":
          return buildYearReport(offset);
        default:
          return buildMonthReport(offset);
      }
    }

    const response = await apiClient.get<AnalyticsReportResponse>(
      "/analytics",
      {
        params: { period, offset },
        signal,
      },
    );
    return response.data;
  },
};
