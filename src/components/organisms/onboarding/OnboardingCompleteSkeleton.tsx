"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonAuthFrame } from "@/components/molecules/SkeletonAuthFrame";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const OnboardingCompleteSkeleton = () => (
  <SkeletonAuthFrame>
    <Box sx={styles.container}>
      <Box sx={styles.content}>
        <Skeleton
          variant="rounded"
          width={140}
          height={140}
          sx={styles.illustration}
        />
        <Skeleton variant="text" width={196} height={32} />
        <Box sx={styles.subtitle}>
          <Skeleton variant="text" width={220} height={18} />
          <Skeleton variant="text" width={180} height={18} />
        </Box>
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
  container: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    px: 2,
    pt: "clamp(64px, 16.2svh, 137px)",
    pb: "max(clamp(24px, 10svh, 88px), env(safe-area-inset-bottom))",
  },
  content: {
    display: "grid",
    flex: 1,
    alignContent: "start",
    justifyItems: "center",
    gap: 4,
    pb: 8,
  },
  illustration: {
    borderRadius: `${radiusTokens.xl}px`,
  },
  subtitle: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 0.5,
  },
});
// #endregion
