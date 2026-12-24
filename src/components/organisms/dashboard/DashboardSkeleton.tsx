"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonHeroCard } from "@/components/molecules/SkeletonHeroCard";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface DashboardSkeletonProps {
  includeChrome?: boolean;
}

const PERIOD_KEYS = ["p1", "p2", "p3", "p4"] as const;
const CATEGORY_KEYS = ["c1", "c2", "c3", "c4"] as const;
// #endregion

// #region MAIN RENDER
export const DashboardSkeleton = ({
  includeChrome = false,
}: DashboardSkeletonProps) => {
  const body = (
    <>
      <Box sx={styles.periodBar}>
        {PERIOD_KEYS.map((key) => (
          <Skeleton key={key} variant="rounded" height={36} />
        ))}
      </Box>

      <SkeletonHeroCard showAccessory>
        <Box sx={styles.heroSplit}>
          <Box sx={styles.metricCol}>
            <Skeleton variant="text" width="68%" height={14} />
            <Skeleton variant="text" width="82%" height={22} />
          </Box>
          <Box sx={styles.metricCol}>
            <Skeleton variant="text" width="68%" height={14} />
            <Skeleton variant="text" width="82%" height={22} />
          </Box>
        </Box>
      </SkeletonHeroCard>

      <Card sx={styles.aiBanner}>
        <Skeleton
          variant="rounded"
          width={68}
          height={22}
          sx={styles.aiBadge}
        />
        <Box sx={styles.aiLines}>
          <Skeleton variant="text" width="92%" height={14} />
          <Skeleton variant="text" width="68%" height={14} />
        </Box>
      </Card>

      <Box sx={styles.sectionBlock}>
        <Skeleton variant="text" width={140} height={20} />
        <Box sx={styles.categoryGrid}>
          {CATEGORY_KEYS.map((key) => (
            <Card key={key} sx={styles.categoryCard}>
              <Box sx={styles.categoryTop}>
                <Skeleton variant="text" width="58%" height={16} />
                <Skeleton variant="text" width={30} height={16} />
              </Box>
              <Skeleton variant="text" width="76%" height={20} />
              <Skeleton
                variant="rounded"
                width="100%"
                height={6}
                sx={styles.pill}
              />
            </Card>
          ))}
        </Box>
      </Box>

      <Box sx={styles.sectionBlock}>
        <Box sx={styles.sectionHeaderRow}>
          <Skeleton variant="text" width={144} height={20} />
          <Skeleton variant="text" width={76} height={16} />
        </Box>
        <SkeletonListCard variant="transaction" rows={4} />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader variant="brand" />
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
  heroSplit: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  metricCol: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  aiBanner: {
    p: 2,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  aiBadge: {
    borderRadius: `${radiusTokens.pill}px`,
    flexShrink: 0,
  },
  aiLines: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  sectionHeaderRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  categoryGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 2,
  },
  categoryCard: {
    p: 3,
    borderRadius: `${radiusTokens.lg}px`,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  categoryTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
