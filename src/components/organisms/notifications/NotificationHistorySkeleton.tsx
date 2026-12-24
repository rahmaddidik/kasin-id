"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface NotificationHistorySkeletonProps {
  includeChrome?: boolean;
}

const CHIP_WIDTHS = [
  { key: "h1", width: 64 },
  { key: "h2", width: 88 },
  { key: "h3", width: 80 },
  { key: "h4", width: 72 },
  { key: "h5", width: 84 },
] as const;
// #endregion

// #region MAIN RENDER
export const NotificationHistorySkeleton = ({
  includeChrome = false,
}: NotificationHistorySkeletonProps) => {
  const body = (
    <>
      <Box sx={styles.groupBlock}>
        <Skeleton variant="text" width={88} height={14} />
        <SkeletonListCard variant="notification" rows={3} />
      </Box>

      <Box sx={styles.groupBlock}>
        <Skeleton variant="text" width={96} height={14} />
        <SkeletonListCard variant="notification" rows={2} />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Riwayat Notifikasi" showBack />
      <Skeleton variant="rounded" width="100%" height={44} />
      <Box sx={styles.chipRow}>
        {CHIP_WIDTHS.map((chip) => (
          <Skeleton
            key={chip.key}
            variant="rounded"
            width={chip.width}
            height={36}
            sx={styles.chip}
          />
        ))}
      </Box>
      <Skeleton variant="text" width={140} height={16} />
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
    pb: 6,
  },
  contentStack: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  chipRow: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    overflow: "hidden",
  },
  chip: {
    borderRadius: `${radiusTokens.pill}px`,
    flexShrink: 0,
  },
  groupBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
});
// #endregion
