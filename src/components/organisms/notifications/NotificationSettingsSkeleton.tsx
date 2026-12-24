"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface NotificationSettingsSkeletonProps {
  includeChrome?: boolean;
}
// #endregion

// #region MAIN RENDER
export const NotificationSettingsSkeleton = ({
  includeChrome = false,
}: NotificationSettingsSkeletonProps) => {
  const body = (
    <>
      <Box sx={styles.sectionBlock}>
        <Skeleton variant="text" width={96} height={20} />
        <SkeletonListCard variant="preference" rows={2} withDividers />
      </Box>

      <Box sx={styles.sectionBlock}>
        <Skeleton variant="text" width={136} height={20} />
        <SkeletonListCard variant="preference" rows={2} withDividers />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Pengaturan Notifikasi" showBack />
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
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
});
// #endregion
