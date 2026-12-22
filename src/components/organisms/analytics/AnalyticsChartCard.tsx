"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { StatusPill } from "@/components/atoms/StatusPill";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { CashflowTrendChart } from "@/components/organisms/analytics/CashflowTrendChart";
import { IncomeExpenseBarChart } from "@/components/organisms/analytics/IncomeExpenseBarChart";
import { radiusTokens } from "@/theme";
import type {
  AnalyticsChartMode,
  AnalyticsReportResponse,
} from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AnalyticsChartCardProps {
  report: AnalyticsReportResponse;
  chartMode: AnalyticsChartMode;
  masked: boolean;
  onChangeMode: (mode: AnalyticsChartMode) => void;
}
// #endregion

// #region MAIN RENDER
export const AnalyticsChartCard = ({
  report,
  chartMode,
  masked,
  onChangeMode,
}: AnalyticsChartCardProps) => (
  <Card sx={styles.card}>
    <Box sx={styles.topRow}>
      <Typography variant="subtitle2">
        {chartMode === "cashflow"
          ? report.chartTitle
          : `Masuk vs Keluar (${report.periodTitle.split(" ")[0]})`}
      </Typography>
    </Box>
    <SegmentedTabGroup
      variant="surface"
      value={chartMode}
      onChange={onChangeMode}
      ariaLabel="Mode grafik"
      options={[
        { value: "cashflow", label: "Cashflow" },
        { value: "income_expense", label: "Masuk/Keluar" },
      ]}
    />

    <Box sx={styles.legendRow}>
      <Box sx={styles.legendGroup}>
        <Box sx={styles.legendItem}>
          <Box
            sx={
              chartMode === "cashflow"
                ? styles.legendDashPrimary
                : styles.legendDotPrimary
            }
          />
          <Typography variant="caption" color="text.primary">
            {chartMode === "cashflow"
              ? report.currentLegendLabel
              : `Masuk ${formatRupiah(report.totalIncome, { compact: true, masked })}`}
          </Typography>
        </Box>
        <Box sx={styles.legendItem}>
          <Box
            sx={
              chartMode === "cashflow"
                ? styles.legendDashMuted
                : styles.legendDotMuted
            }
          />
          <Typography variant="caption" color="text.secondary">
            {chartMode === "cashflow"
              ? report.baselineLegendLabel
              : `Keluar ${formatRupiah(report.totalExpense, { compact: true, masked })}`}
          </Typography>
        </Box>
      </Box>

      <StatusPill
        size="sm"
        tone={report.chartDeltaPositive ? "success" : "error"}
        label={masked ? "••••" : report.chartDeltaPill}
      />
    </Box>

    {chartMode === "cashflow" ? (
      <CashflowTrendChart
        points={report.points}
        currentLegendLabel={report.currentLegendLabel}
        baselineLegendLabel={report.baselineLegendLabel}
        masked={masked}
      />
    ) : (
      <IncomeExpenseBarChart barPoints={report.barPoints} masked={masked} />
    )}
  </Card>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  topRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  legendRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
    flexWrap: "wrap",
  },
  legendGroup: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: 0.75,
  },
  legendDashPrimary: {
    width: 12,
    height: 3,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  legendDashMuted: {
    width: 12,
    height: 3,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.400",
  },
  legendDotPrimary: {
    width: 8,
    height: 8,
    borderRadius: `${radiusTokens.xs}px`,
    bgcolor: "primary.main",
  },
  legendDotMuted: {
    width: 8,
    height: 8,
    borderRadius: `${radiusTokens.xs}px`,
    bgcolor: "grey.500",
  },
});
// #endregion
