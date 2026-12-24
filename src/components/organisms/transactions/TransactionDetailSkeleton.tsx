"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface TransactionDetailSkeletonProps {
  includeChrome?: boolean;
}

const ITEM_KEYS = ["i1", "i2", "i3"] as const;
// #endregion

// #region MAIN RENDER
export const TransactionDetailSkeleton = ({
  includeChrome = false,
}: TransactionDetailSkeletonProps) => {
  const body = (
    <>
      <Card sx={styles.heroCard}>
        <Skeleton variant="rounded" width={156} height={24} sx={styles.pill} />
        <Skeleton variant="text" width={160} height={22} />
        <Skeleton variant="rounded" width={196} height={38} />
        <Skeleton variant="text" width={210} height={16} />
      </Card>

      <Card sx={styles.sectionCard}>
        <Box sx={styles.sectionHeader}>
          <Skeleton variant="text" width={140} height={16} />
          <Skeleton variant="rounded" width={72} height={22} sx={styles.pill} />
        </Box>
        <Box sx={styles.listStack}>
          {ITEM_KEYS.map((key) => (
            <Box key={key} sx={styles.metaRow}>
              <Skeleton variant="text" width="52%" height={16} />
              <Skeleton variant="text" width="24%" height={16} />
            </Box>
          ))}
        </Box>
        <Divider />
        <Box sx={styles.metaRow}>
          <Skeleton variant="text" width="36%" height={18} />
          <Skeleton variant="text" width="28%" height={18} />
        </Box>
      </Card>

      <SkeletonListCard variant="detail" rows={4} />

      <Box sx={styles.actionFooter}>
        <Skeleton
          variant="rounded"
          width={96}
          height={sizeTokens.controlHeight}
        />
        <Skeleton
          variant="rounded"
          height={sizeTokens.controlHeight}
          sx={styles.editButton}
        />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Detail Transaksi" showBack showRightPill />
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
  heroCard: {
    p: 4,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1.5,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  sectionCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  listStack: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  metaRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  actionFooter: {
    mt: "auto",
    mx: -4,
    px: 4,
    pt: 3,
    pb: 4,
    bgcolor: "background.paper",
    borderTop: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  editButton: {
    flex: 1,
  },
});
// #endregion
