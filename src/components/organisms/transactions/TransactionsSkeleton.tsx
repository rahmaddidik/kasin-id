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
export interface TransactionsSkeletonProps {
  includeChrome?: boolean;
}

const CHIP_WIDTHS = [
  { key: "c1", width: 64 },
  { key: "c2", width: 92 },
  { key: "c3", width: 76 },
  { key: "c4", width: 88 },
  { key: "c5", width: 72 },
] as const;
// #endregion

// #region MAIN RENDER
export const TransactionsSkeleton = ({
  includeChrome = false,
}: TransactionsSkeletonProps) => {
  const body = (
    <>
      <Card sx={styles.summaryStrip}>
        <Box sx={styles.summaryItem}>
          <Skeleton variant="text" width={68} height={14} />
          <Skeleton variant="text" width={108} height={20} />
        </Box>
        <Box sx={styles.summaryItem}>
          <Skeleton variant="text" width={72} height={14} />
          <Skeleton variant="text" width={108} height={20} />
        </Box>
      </Card>

      <Box sx={styles.groupBlock}>
        <Box sx={styles.groupHeader}>
          <Skeleton variant="text" width={96} height={16} />
          <Skeleton variant="text" width={116} height={14} />
        </Box>
        <SkeletonListCard variant="transaction" rows={3} />
      </Box>

      <Box sx={styles.groupBlock}>
        <Box sx={styles.groupHeader}>
          <Skeleton variant="text" width={104} height={16} />
          <Skeleton variant="text" width={110} height={14} />
        </Box>
        <SkeletonListCard variant="transaction" rows={2} />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Riwayat Transaksi" showBack showRightPill />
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
  summaryStrip: {
    p: 3,
    bgcolor: "grey.50",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 3,
  },
  summaryItem: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  groupBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  groupHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
});
// #endregion
