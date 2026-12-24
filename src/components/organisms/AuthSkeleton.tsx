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
export const AuthSkeleton = () => (
  <SkeletonAuthFrame>
    <Box sx={styles.container}>
      <Box sx={styles.brand}>
        <Skeleton variant="rounded" width={116} height={32} />
      </Box>
      <Skeleton variant="rounded" width="100%" height={196} sx={styles.hero} />
      <Box sx={styles.heading}>
        <Skeleton variant="text" width="82%" height={36} />
        <Skeleton variant="text" width="56%" height={36} />
        <Skeleton variant="text" width="90%" height={18} />
        <Skeleton variant="text" width="72%" height={18} />
      </Box>
      <Box sx={styles.actions}>
        <Skeleton
          variant="rounded"
          width="100%"
          height={sizeTokens.controlHeight}
          sx={styles.pill}
        />
        <Box sx={styles.demoWrap}>
          <Skeleton variant="text" width={120} height={24} />
        </Box>
      </Box>
    </Box>
  </SkeletonAuthFrame>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    display: "flex",
    flexDirection: "column",
    px: 2,
    pt: (theme) =>
      `max(${theme.spacing(12)}, calc(env(safe-area-inset-top) + ${theme.spacing(3)}))`,
    pb: 6,
  },
  brand: {
    minHeight: (theme) => theme.spacing(9.5),
    mb: 5,
    display: "flex",
    alignItems: "center",
  },
  hero: {
    borderRadius: `${radiusTokens.lg}px`,
  },
  heading: {
    display: "grid",
    gap: 1.5,
    mt: 7.5,
  },
  actions: {
    display: "grid",
    gap: 5.5,
    mt: 8,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  demoWrap: {
    display: "flex",
    justifyContent: "center",
  },
});
// #endregion
