"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonAuthFrame } from "@/components/molecules/SkeletonAuthFrame";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const InvitationAcceptanceSkeleton = () => (
  <SkeletonAuthFrame>
    <Box sx={styles.root}>
      <Skeleton variant="rounded" width={116} height={32} />
      <Skeleton variant="text" width="76%" height={32} />
      <Box sx={styles.desc}>
        <Skeleton variant="text" width="88%" height={18} />
        <Skeleton variant="text" width="66%" height={18} />
      </Box>
      <Skeleton
        variant="rounded"
        width="100%"
        height={sizeTokens.controlHeight}
      />
      <Skeleton variant="text" width={128} height={24} />
    </Box>
  </SkeletonAuthFrame>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    alignItems: "center",
    px: 4,
    py: 12,
  },
  desc: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 0.5,
  },
});
// #endregion
