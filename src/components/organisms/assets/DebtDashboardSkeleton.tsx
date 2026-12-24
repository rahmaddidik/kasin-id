"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonHeroCard } from "@/components/molecules/SkeletonHeroCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface DebtDashboardSkeletonProps {
  includeChrome?: boolean;
}

const TAB_KEYS = ["t1", "t2"] as const;
const DEBT_KEYS = ["d1", "d2"] as const;
// #endregion

// #region MAIN RENDER
export const DebtDashboardSkeleton = ({
  includeChrome = false,
}: DebtDashboardSkeletonProps) => {
  const body = (
    <>
      <SkeletonHeroCard>
        <Box sx={styles.splitRow}>
          <Box sx={styles.metricCol}>
            <Skeleton variant="text" width="64%" height={14} />
            <Skeleton variant="text" width="84%" height={20} />
          </Box>
          <Box sx={styles.metricCol}>
            <Skeleton variant="text" width="72%" height={14} />
            <Skeleton variant="text" width="80%" height={20} />
          </Box>
        </Box>
      </SkeletonHeroCard>

      <Card sx={styles.dueCard}>
        <Skeleton variant="rounded" width={36} height={36} />
        <Box sx={styles.dueMeta}>
          <Skeleton variant="text" width="76%" height={16} />
          <Skeleton variant="text" width="58%" height={14} />
        </Box>
        <Skeleton variant="rounded" width={64} height={32} />
      </Card>

      <Box sx={styles.sectionBlock}>
        <Box sx={styles.sectionHeaderRow}>
          <Skeleton variant="text" width={132} height={20} />
          <Skeleton
            variant="rounded"
            width={116}
            height={28}
            sx={styles.pill}
          />
        </Box>

        <Box sx={styles.debtStack}>
          {DEBT_KEYS.map((key) => (
            <Card key={key} sx={styles.debtCard}>
              <Box sx={styles.debtTop}>
                <Skeleton variant="text" width="44%" height={18} />
                <Skeleton variant="text" width="26%" height={18} />
              </Box>
              <Skeleton
                variant="rounded"
                width="100%"
                height={6}
                sx={styles.pill}
              />
              <Box sx={styles.debtBottom}>
                <Skeleton variant="text" width="38%" height={14} />
                <Skeleton variant="text" width="26%" height={14} />
              </Box>
              <Box sx={styles.debtActions}>
                <Skeleton variant="text" width={128} height={14} />
                <Skeleton variant="text" width={48} height={24} />
              </Box>
            </Card>
          ))}
        </Box>
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader variant="main" title="Aset & Cicilan" />
      <Box sx={styles.tabBar}>
        {TAB_KEYS.map((key) => (
          <Skeleton key={key} variant="rounded" height={36} />
        ))}
      </Box>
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
  tabBar: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
  },
  splitRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  metricCol: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  dueCard: {
    p: 3,
    bgcolor: "grey.50",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  dueMeta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  sectionHeaderRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  debtStack: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  debtCard: {
    p: 3,
    borderRadius: `${radiusTokens.lg}px`,
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  debtTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  debtBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  debtActions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
