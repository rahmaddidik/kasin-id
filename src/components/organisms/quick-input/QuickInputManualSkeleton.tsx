"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
const TYPE_KEYS = ["t1", "t2", "t3"] as const;
const FIELD_KEYS = ["f1", "f2", "f3"] as const;
// #endregion

// #region MAIN RENDER
export const QuickInputManualSkeleton = () => (
  <Box sx={styles.root}>
    <Box sx={styles.typeBar}>
      {TYPE_KEYS.map((key) => (
        <Skeleton key={key} variant="rounded" height={36} />
      ))}
    </Box>
    <Skeleton variant="rounded" width="100%" height={88} sx={styles.amount} />
    {FIELD_KEYS.map((key) => (
      <Box key={key} sx={styles.fieldGroup}>
        <Skeleton variant="text" width={92} height={16} />
        <Skeleton
          variant="rounded"
          width="100%"
          height={sizeTokens.controlHeight}
        />
      </Box>
    ))}
    <Skeleton
      variant="rounded"
      width="100%"
      height={sizeTokens.controlHeight}
    />
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  typeBar: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
  },
  amount: {
    borderRadius: `${radiusTokens.lg}px`,
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
});
// #endregion
