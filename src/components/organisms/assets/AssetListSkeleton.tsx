"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonHeroCard } from "@/components/molecules/SkeletonHeroCard";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AssetListSkeletonProps {
  includeChrome?: boolean;
}

const TAB_KEYS = ["t1", "t2"] as const;
const CHIP_KEYS = ["a1", "a2", "a3"] as const;
// #endregion

// #region MAIN RENDER
export const AssetListSkeleton = ({
  includeChrome = false,
}: AssetListSkeletonProps) => {
  const body = (
    <>
      <SkeletonHeroCard showAccessory accessoryWidth={104}>
        <Box sx={styles.breakdownGrid}>
          {CHIP_KEYS.map((key) => (
            <Skeleton key={key} variant="rounded" height={32} />
          ))}
        </Box>
      </SkeletonHeroCard>

      <Box sx={styles.sectionBlock}>
        <Box sx={styles.sectionHeaderRow}>
          <Skeleton variant="text" width={144} height={20} />
          <Skeleton
            variant="rounded"
            width={108}
            height={28}
            sx={styles.pill}
          />
        </Box>
        <SkeletonListCard variant="account" rows={3} withDividers />
      </Box>

      <Box sx={styles.sectionBlock}>
        <Skeleton variant="text" width={164} height={20} />
        <SkeletonListCard variant="account" rows={2} withDividers />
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
  breakdownGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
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
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
