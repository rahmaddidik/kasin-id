"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type {
  AnalyticsChartMode,
  AnalyticsReportResponse,
} from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AnalyticsKpiGridProps {
  report: AnalyticsReportResponse;
  chartMode: AnalyticsChartMode;
  masked: boolean;
}

interface KpiCardProps {
  activeTone?: "success" | "error" | "info";
}
// #endregion

// #region MAIN RENDER
export const AnalyticsKpiGrid = ({
  report,
  chartMode,
  masked,
}: AnalyticsKpiGridProps) => {
  const netSurplus = report.netCashflow >= 0;
  const showIncomeExpense = chartMode === "income_expense";

  return (
    <Box sx={styles.kpiGrid}>
      <KpiCard activeTone={showIncomeExpense ? "success" : undefined}>
        <Typography variant="caption" color="text.secondary">
          Masuk
        </Typography>
        <Typography variant="subtitle2">
          {formatRupiah(report.totalIncome, { compact: true, masked })}
        </Typography>
        <Typography variant="caption" color="success.main">
          {report.incomeDeltaLabel}
        </Typography>
      </KpiCard>

      <KpiCard activeTone={showIncomeExpense ? "error" : undefined}>
        <Typography variant="caption" color="text.secondary">
          Keluar
        </Typography>
        <Typography variant="subtitle2">
          {formatRupiah(report.totalExpense, { compact: true, masked })}
        </Typography>
        <Typography
          variant="caption"
          color={report.expenseDeltaPositive ? "success.main" : "error.main"}
        >
          {report.expenseDeltaLabel}
        </Typography>
      </KpiCard>

      <KpiCard activeTone={chartMode === "cashflow" ? "info" : undefined}>
        <Typography
          variant="caption"
          color={netSurplus ? "success.main" : "error.main"}
        >
          Cashflow
        </Typography>
        <Typography
          variant="subtitle2"
          color={netSurplus ? "success.main" : "error.main"}
        >
          {formatRupiah(report.netCashflow, {
            compact: true,
            signed: true,
            masked,
          })}
        </Typography>
        <Typography
          variant="caption"
          color={netSurplus ? "success.main" : "error.main"}
        >
          {report.cashflowDeltaLabel}
        </Typography>
      </KpiCard>
    </Box>
  );
};
// #endregion

// #region STYLES
const KpiCard = styled(Card, {
  shouldForwardProp: (prop) => prop !== "activeTone",
})<KpiCardProps>(({ theme, activeTone }) => ({
  padding: theme.spacing(2.5),
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing(0.5),
  ...(activeTone && {
    borderWidth: 1.5,
    borderColor: theme.palette[activeTone].main,
    backgroundColor: theme.palette[activeTone].light,
  }),
}));

const styles = generateSxStyle({
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 1.5,
  },
});
// #endregion
