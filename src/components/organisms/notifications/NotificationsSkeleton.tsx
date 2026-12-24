"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface NotificationsSkeletonProps {
  includeChrome?: boolean;
}
// #endregion

// #region MAIN RENDER
export const NotificationsSkeleton = ({
  includeChrome = false,
}: NotificationsSkeletonProps) => {
  const body = (
    <>
      <Card sx={styles.attentionCard}>
        <Skeleton variant="rounded" width={40} height={40} />
        <Box sx={styles.attentionMeta}>
          <Skeleton variant="text" width="64%" height={18} />
          <Skeleton variant="text" width="84%" height={14} />
        </Box>
        <Skeleton variant="rounded" width={16} height={16} />
      </Card>

      <Box sx={styles.sectionHeaderRow}>
        <Skeleton variant="text" width={128} height={20} />
        <Skeleton variant="text" width={118} height={16} />
      </Box>

      <Box sx={styles.groupBlock}>
        <Skeleton variant="text" width={72} height={14} />
        <SkeletonListCard variant="notification" rows={4} />
      </Box>

      <Skeleton variant="rounded" width="100%" height={40} />
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Notifikasi" showBack showRightIcon />
      <Box sx={styles.chipRow}>
        <Skeleton variant="rounded" width={76} height={36} sx={styles.chip} />
        <Skeleton variant="rounded" width={124} height={36} sx={styles.chip} />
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
  },
  chip: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  attentionCard: {
    p: 3,
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  attentionMeta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  sectionHeaderRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  groupBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
});
// #endregion
