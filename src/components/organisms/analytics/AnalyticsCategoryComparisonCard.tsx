"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import type { AnalyticsComparisonRow } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AnalyticsCategoryComparisonCardProps {
  title: string;
  rows: readonly AnalyticsComparisonRow[];
  masked: boolean;
}
// #endregion

// #region MAIN RENDER
export const AnalyticsCategoryComparisonCard = ({
  title,
  rows,
  masked,
}: AnalyticsCategoryComparisonCardProps) => (
  <Card sx={styles.comparisonCard}>
    <Typography variant="subtitle1">{title}</Typography>
    <Box sx={styles.comparisonList}>
      {rows.map((row) => (
        <Box key={row.label} sx={styles.comparisonRow}>
          <Typography
            variant="caption"
            color={
              row.colorKey === "neutral"
                ? "text.primary"
                : `category.${row.colorKey}.text`
            }
          >
            {row.label}
            {row.shareLabel ? ` (${row.shareLabel})` : ""}
          </Typography>
          <Typography
            variant="caption"
            color={
              row.key === "operasional" || row.key === "saving"
                ? row.isPositive
                  ? "success.main"
                  : "error.main"
                : "text.secondary"
            }
          >
            {masked ? "••••" : `${row.amountLabel} (${row.deltaLabel})`}
          </Typography>
        </Box>
      ))}
    </Box>
  </Card>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  comparisonCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  comparisonList: {
    display: "flex",
    flexDirection: "column",
    gap: 1.25,
  },
  comparisonRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
});
// #endregion
