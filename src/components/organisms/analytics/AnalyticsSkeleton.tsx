"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AnalyticsSkeletonProps {
  includeChrome?: boolean;
}

const PERIOD_KEYS = ["p1", "p2", "p3", "p4"] as const;
const KPI_KEYS = ["k1", "k2", "k3"] as const;
const TABLE_KEYS = ["t1", "t2", "t3", "t4"] as const;
const COMPARE_KEYS = ["c1", "c2", "c3", "c4"] as const;
// #endregion

// #region MAIN RENDER
export const AnalyticsSkeleton = ({
  includeChrome = false,
}: AnalyticsSkeletonProps) => {
  const body = (
    <>
      <Box sx={styles.periodBar}>
        {PERIOD_KEYS.map((key) => (
          <Skeleton key={key} variant="rounded" height={36} />
        ))}
      </Box>

      <Card sx={styles.navigatorCard}>
        <Skeleton variant="rounded" width={156} height={28} />
        <Skeleton variant="text" width={88} height={16} />
      </Card>

      <Box sx={styles.kpiGrid}>
        {KPI_KEYS.map((key) => (
          <Card key={key} sx={styles.kpiCard}>
            <Skeleton variant="text" width="54%" height={14} />
            <Skeleton variant="text" width="82%" height={20} />
            <Skeleton variant="text" width="66%" height={14} />
          </Card>
        ))}
      </Box>

      <Card sx={styles.chartCard}>
        <Skeleton variant="text" width="52%" height={20} />
        <Box sx={styles.surfaceTabs}>
          <Skeleton variant="rounded" height={36} />
          <Skeleton variant="rounded" height={36} />
        </Box>
        <Box sx={styles.legendRow}>
          <Skeleton variant="text" width="56%" height={16} />
          <Skeleton variant="rounded" width={64} height={22} sx={styles.pill} />
        </Box>
        <Skeleton variant="rounded" width="100%" height={200} />
      </Card>

      <Card sx={styles.summaryCard}>
        <Box>
          <Skeleton variant="text" width={144} height={20} />
          <Skeleton variant="text" width={96} height={14} />
        </Box>
        <Box sx={styles.tableRows}>
          {TABLE_KEYS.map((key) => (
            <Box key={key} sx={styles.tableRow}>
              <Skeleton variant="text" width="44%" height={16} />
              <Skeleton variant="text" width="22%" height={16} />
              <Skeleton variant="text" width="22%" height={16} />
            </Box>
          ))}
        </Box>
        <Divider />
        <Box>
          <Skeleton variant="text" width={88} height={14} />
          <Skeleton variant="text" width={148} height={26} />
        </Box>
      </Card>

      <Card sx={styles.comparisonCard}>
        <Skeleton variant="text" width={168} height={20} />
        <Box sx={styles.comparisonList}>
          {COMPARE_KEYS.map((key) => (
            <Box key={key} sx={styles.comparisonRow}>
              <Skeleton variant="text" width="42%" height={16} />
              <Skeleton variant="text" width="34%" height={16} />
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={styles.healthCard}>
        <Box sx={styles.healthTopRow}>
          <Skeleton variant="text" width={140} height={18} />
          <Box sx={styles.healthRight}>
            <Skeleton
              variant="rounded"
              width={64}
              height={22}
              sx={styles.pill}
            />
            <Skeleton variant="circular" width={28} height={28} />
          </Box>
        </Box>
        <Skeleton variant="text" width="92%" height={14} />
        <Skeleton variant="text" width="76%" height={14} />
      </Card>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader
        variant="main"
        title="Analytics"
        extraActionCount={1}
      />
      <Box sx={styles.contentStack}>{body}</Box>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  chromeRoot: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  contentStack: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  periodBar: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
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
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 1.5,
  },
  kpiCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
  },
  chartCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  surfaceTabs: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
  },
  legendRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  summaryCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  tableRows: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  tableRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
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
  healthCard: {
    p: 3,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  healthTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  healthRight: {
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
});
// #endregion
