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
export interface BudgetMonthlySkeletonProps {
  includeChrome?: boolean;
}

const TAB_KEYS = ["t1", "t2"] as const;
const CATEGORY_KEYS = ["b1", "b2", "b3", "b4"] as const;
const SUB_KEYS = ["s1", "s2"] as const;
// #endregion

// #region MAIN RENDER
export const BudgetMonthlySkeleton = ({
  includeChrome = false,
}: BudgetMonthlySkeletonProps) => {
  const body = (
    <>
      <SkeletonHeroCard showAccessory accessoryWidth={112}>
        <Skeleton variant="rounded" width="100%" height={8} sx={styles.pill} />
        <Box sx={styles.heroPills}>
          <Skeleton variant="rounded" width={92} height={24} sx={styles.pill} />
          <Skeleton
            variant="rounded"
            width={136}
            height={24}
            sx={styles.pill}
          />
        </Box>
      </SkeletonHeroCard>

      <Card sx={styles.configCard}>
        <Box sx={styles.configLeft}>
          <Skeleton variant="rounded" width={38} height={38} />
          <Box sx={styles.textStack}>
            <Skeleton variant="text" width={156} height={18} />
            <Skeleton variant="text" width={196} height={14} />
          </Box>
        </Box>
        <Skeleton variant="rounded" width={64} height={32} sx={styles.pill} />
      </Card>

      <Box sx={styles.categoryStack}>
        {CATEGORY_KEYS.map((catKey) => (
          <Card key={catKey} sx={styles.categoryCard}>
            <Box sx={styles.categoryHeader}>
              <Box sx={styles.categoryLeft}>
                <Skeleton variant="rounded" width={18} height={18} />
                <Skeleton variant="text" width={104} height={18} />
              </Box>
              <Skeleton variant="text" width={112} height={16} />
            </Box>
            <Skeleton
              variant="rounded"
              width="100%"
              height={6}
              sx={styles.pill}
            />
            <Box sx={styles.subList}>
              {SUB_KEYS.map((subKey) => (
                <Box key={subKey} sx={styles.subRow}>
                  <Skeleton variant="text" width="42%" height={14} />
                  <Skeleton variant="text" width="22%" height={14} />
                </Box>
              ))}
            </Box>
          </Card>
        ))}
      </Box>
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
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  heroPills: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    flexWrap: "wrap",
  },
  configCard: {
    p: 3,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  configLeft: {
    flex: 1,
    minWidth: 0,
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
  categoryStack: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  categoryCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  categoryHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  categoryLeft: {
    display: "flex",
    alignItems: "center",
    gap: 1.25,
  },
  subList: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  subRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
});
// #endregion
