"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { useState } from "react";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { MainPageHeader } from "@/components/molecules/MainPageHeader";
import { PeriodSwitcher } from "@/components/molecules/PeriodSwitcher";
import { AnalyticsCashflowSummaryCard } from "@/components/organisms/analytics/AnalyticsCashflowSummaryCard";
import { AnalyticsCategoryComparisonCard } from "@/components/organisms/analytics/AnalyticsCategoryComparisonCard";
import { AnalyticsChartCard } from "@/components/organisms/analytics/AnalyticsChartCard";
import { AnalyticsHealthCard } from "@/components/organisms/analytics/AnalyticsHealthCard";
import { AnalyticsKpiGrid } from "@/components/organisms/analytics/AnalyticsKpiGrid";
import { AnalyticsSkeleton } from "@/components/organisms/analytics/AnalyticsSkeleton";
import { ExportReportSheet } from "@/components/organisms/analytics/ExportReportSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useAiInsightsMutation } from "@/hooks/queries/useAi";
import { useAnalyticsReportQuery } from "@/hooks/queries/useAnalytics";
import { useHouseholdSettingsQuery } from "@/hooks/queries/useSettings";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { sizeTokens } from "@/theme/tokens";
import type {
  AnalyticsChartMode,
  AnalyticsReportResponse,
  PeriodScope,
} from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
const isPeriodScope = (val: string | null): val is PeriodScope =>
  val === "day" || val === "week" || val === "month" || val === "year";
// #endregion

// #region MAIN RENDER
export const AnalyticsView = () => {
  const { searchParams, open, replace } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const { data: settings } = useHouseholdSettingsQuery();
  const masked = Boolean(settings?.privacyMasked);

  const periodParam = searchParams.get("period");
  const period: PeriodScope = isPeriodScope(periodParam)
    ? periodParam
    : "month";

  const [offset, setOffset] = useState(0);
  const [chartMode, setChartMode] = useState<AnalyticsChartMode>("cashflow");
  const [aiOverride, setAiOverride] = useState<{
    report: AnalyticsReportResponse;
    insight: string;
  } | null>(null);

  const { data, isLoading, error, isError, isPlaceholderData } =
    useAnalyticsReportQuery(period, offset);
  const insightMutation = useAiInsightsMutation();

  const handleChangePeriod = (nextPeriod: PeriodScope) => {
    setOffset(0);
    setAiOverride(null);
    replace({ period: nextPeriod });
  };

  const handleRefreshAiInsight = async () => {
    if (!data || isError || isPlaceholderData) return;
    try {
      const surplusPercent =
        data.totalIncome > 0
          ? Math.round((data.netCashflow / data.totalIncome) * 100)
          : 0;
      const topCategoryLabel =
        data.categoryComparisons[0]?.label ?? "Operasional";
      const response = await insightMutation.mutateAsync({
        periodLabel: data.periodTitle,
        totalIncome: data.totalIncome,
        totalExpense: data.totalExpense,
        surplusPercent,
        topCategoryLabel,
      });
      setAiOverride({ report: data, insight: response.insight });
    } catch {
      showSnackbar("Gagal memperbarui insight AI", "error");
    }
  };

  return (
    <Box sx={styles.root}>
      <MainPageHeader
        title="Analytics"
        actions={
          <IconButton
            aria-label="Ekspor laporan"
            color="inherit"
            disabled={!data || isError || isPlaceholderData}
            onClick={() =>
              open({ [OVERLAY_PARAM.modal]: MODAL_NAME.exportReport })
            }
            sx={styles.exportButton}
          >
            <Download size={sizeTokens.iconSize} />
          </IconButton>
        }
      />

      <LoadingContentGate
        isLoading={isLoading && !data}
        skeleton={<AnalyticsSkeleton />}
        label="Menyiapkan laporan cashflow..."
        subtitle="Menghitung tren keuangan dan insight Kasin.ID"
      >
        {isUnavailableQueryData(error) || !data ? (
          <Alert severity="error">Gagal memuat laporan cashflow.</Alert>
        ) : (
          <>
            <PeriodSwitcher value={period} onChange={handleChangePeriod} />

            <Card sx={styles.navigatorCard}>
              <Box sx={styles.navigatorControls}>
                <IconButton
                  aria-label="Periode sebelumnya"
                  size="small"
                  disabled={!data.canGoPrev}
                  onClick={() => {
                    setOffset((prev) => prev - 1);
                    setAiOverride(null);
                  }}
                >
                  <ChevronLeft size={16} />
                </IconButton>
                <Typography variant="labelSemibold">
                  {data.periodTitle}
                </Typography>
                <IconButton
                  aria-label="Periode berikutnya"
                  size="small"
                  disabled={!data.canGoNext}
                  onClick={() => {
                    setOffset((prev) => Math.min(0, prev + 1));
                    setAiOverride(null);
                  }}
                >
                  <ChevronRight size={16} />
                </IconButton>
              </Box>
              <Typography variant="caption" color="text.secondary">
                {data.comparisonSubtitle}
              </Typography>
            </Card>

            <AnalyticsKpiGrid
              report={data}
              chartMode={chartMode}
              masked={masked}
            />

            <AnalyticsChartCard
              report={data}
              chartMode={chartMode}
              masked={masked}
              onChangeMode={setChartMode}
            />

            <AnalyticsCashflowSummaryCard report={data} masked={masked} />

            <AnalyticsCategoryComparisonCard
              title={data.comparisonSectionTitle}
              rows={data.categoryComparisons}
              masked={masked}
            />

            <AnalyticsHealthCard
              title={data.healthTitle}
              badgeLabel={data.healthBadgeLabel}
              badgePositive={data.healthBadgePositive}
              description={
                !isPlaceholderData && aiOverride?.report === data
                  ? aiOverride.insight
                  : data.healthDescription
              }
              isRefreshing={insightMutation.isPending}
              canRefresh={!isError && !isPlaceholderData}
              onRefresh={() => void handleRefreshAiInsight()}
            />

            <ExportReportSheet report={data} masked={masked} />
          </>
        )}
      </LoadingContentGate>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  exportButton: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
  },
  navigatorCard: {
    px: 3,
    py: 2,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  navigatorControls: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
});
// #endregion
