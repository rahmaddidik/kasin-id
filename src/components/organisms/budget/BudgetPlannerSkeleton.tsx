"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonHeroCard } from "@/components/molecules/SkeletonHeroCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface BudgetPlannerSkeletonProps {
  includeChrome?: boolean;
}

const TAB_KEYS = ["t1", "t2"] as const;
const PLANNER_KEYS = ["p1", "p2", "p3"] as const;
// #endregion

// #region MAIN RENDER
export const BudgetPlannerSkeleton = ({
  includeChrome = false,
}: BudgetPlannerSkeletonProps) => {
  const body = (
    <>
      <SkeletonHeroCard>
        <Box sx={styles.quotaBar}>
          <Skeleton variant="text" width={140} height={16} />
          <Skeleton variant="text" width={96} height={16} />
        </Box>
      </SkeletonHeroCard>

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

        <Box sx={styles.plannerList}>
          {PLANNER_KEYS.map((key) => (
            <Card key={key} sx={styles.plannerCard}>
              <Box sx={styles.plannerTop}>
                <Box sx={styles.plannerIdentity}>
                  <Skeleton variant="rounded" width={38} height={38} />
                  <Box sx={styles.textStack}>
                    <Skeleton variant="text" width={120} height={18} />
                    <Skeleton variant="text" width={164} height={14} />
                  </Box>
                </Box>
                <Skeleton
                  variant="rounded"
                  width={sizeTokens.controlHeightSmall}
                  height={sizeTokens.controlHeightSmall}
                />
              </Box>
              <Skeleton
                variant="rounded"
                width="100%"
                height={6}
                sx={styles.pill}
              />
              <Box sx={styles.plannerBottom}>
                <Skeleton variant="text" width="54%" height={16} />
                <Skeleton
                  variant="rounded"
                  width={96}
                  height={sizeTokens.controlHeightSmall}
                  sx={styles.pill}
                />
              </Box>
            </Card>
          ))}
        </Box>
      </Box>

      <Card sx={styles.aiBanner}>
        <Skeleton variant="circular" width={18} height={18} />
        <Box sx={styles.aiLines}>
          <Skeleton variant="text" width="90%" height={14} />
          <Skeleton variant="text" width="60%" height={14} />
        </Box>
      </Card>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader variant="main" title="Budget" />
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
  quotaBar: {
    px: 2.5,
    py: 1.5,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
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
  plannerList: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  plannerCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  plannerTop: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 1.5,
  },
  plannerIdentity: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  textStack: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  plannerBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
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
  aiLines: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
});
// #endregion
