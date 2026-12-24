"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonAuthFrame } from "@/components/molecules/SkeletonAuthFrame";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
const STEP_KEYS = ["s1", "s2", "s3", "s4", "s5", "s6"] as const;
// #endregion

// #region MAIN RENDER
export const OnboardingSkeleton = () => (
  <SkeletonAuthFrame>
    <Box sx={styles.root}>
      <Box sx={styles.progressHeader}>
        <Skeleton variant="text" width={120} height={20} />
      </Box>
      <Box sx={styles.progress}>
        {STEP_KEYS.map((key) => (
          <Skeleton key={key} variant="rounded" height={4} sx={styles.pill} />
        ))}
      </Box>
      <Box sx={styles.heading}>
        <Skeleton variant="text" width="74%" height={32} />
        <Skeleton variant="text" width="92%" height={18} />
        <Skeleton variant="text" width="68%" height={18} />
      </Box>
      <Box sx={styles.content}>
        <Skeleton variant="rounded" width="100%" height={56} />
        <Skeleton
          variant="rounded"
          width="100%"
          height={112}
          sx={styles.cardBlock}
        />
      </Box>
      <Skeleton
        variant="rounded"
        width="100%"
        height={sizeTokens.controlHeight}
      />
    </Box>
  </SkeletonAuthFrame>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    px: 2,
    pt: 9,
    pb: 6,
  },
  progressHeader: {
    display: "grid",
    placeItems: "center",
    minHeight: sizeTokens.touchTargetMin,
  },
  progress: {
    display: "grid",
    gridTemplateColumns: "repeat(6, 1fr)",
    gap: 1.5,
    mt: 3,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  heading: {
    display: "grid",
    gap: 2,
    mt: 7,
  },
  content: {
    flex: 1,
    display: "grid",
    alignContent: "start",
    gap: 4,
    py: 6,
  },
  cardBlock: {
    borderRadius: `${radiusTokens.lg}px`,
  },
});
// #endregion
