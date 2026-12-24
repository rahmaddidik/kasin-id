"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { Fragment } from "react";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SkeletonListCardProps {
  variant: "transaction" | "account" | "notification" | "preference" | "detail";
  rows?: number;
  withDividers?: boolean;
}

const ROW_KEYS = ["r1", "r2", "r3", "r4", "r5", "r6"] as const;
// #endregion

// #region MAIN RENDER
export const SkeletonListCard = ({
  variant,
  rows = 3,
  withDividers = false,
}: SkeletonListCardProps) => {
  const keys = ROW_KEYS.slice(0, Math.min(rows, ROW_KEYS.length));

  const cardStyle =
    variant === "account"
      ? styles.cardAccount
      : variant === "preference"
        ? styles.cardPreference
        : variant === "detail"
          ? styles.cardDetail
          : styles.cardCompact;

  return (
    <Card sx={cardStyle}>
      {keys.map((rowKey, index) => (
        <Fragment key={rowKey}>
          {withDividers && index > 0 && <Divider />}
          {variant === "transaction" && (
            <Box sx={styles.compactRow}>
              <Skeleton variant="rounded" width={38} height={38} />
              <Box sx={styles.meta}>
                <Skeleton variant="text" width="58%" height={18} />
                <Skeleton variant="text" width="74%" height={14} />
              </Box>
              <Skeleton variant="text" width={72} height={18} />
            </Box>
          )}
          {variant === "account" && (
            <Box sx={styles.accountRow}>
              <Skeleton
                variant="rounded"
                width={48}
                height={sizeTokens.accountBadgeHeight}
              />
              <Box sx={styles.meta}>
                <Skeleton variant="text" width="54%" height={18} />
                <Skeleton variant="text" width="42%" height={14} />
              </Box>
              <Skeleton variant="text" width={80} height={18} />
            </Box>
          )}
          {variant === "notification" && (
            <Box sx={styles.compactRow}>
              <Skeleton variant="rounded" width={40} height={40} />
              <Box sx={styles.meta}>
                <Skeleton variant="text" width="64%" height={18} />
                <Skeleton variant="text" width="88%" height={14} />
                <Skeleton variant="text" width="36%" height={14} />
              </Box>
              <Skeleton variant="circular" width={8} height={8} />
            </Box>
          )}
          {variant === "preference" && (
            <Box sx={styles.preferenceRow}>
              <Skeleton variant="rounded" width={40} height={40} />
              <Box sx={styles.meta}>
                <Skeleton variant="text" width="52%" height={18} />
                <Skeleton variant="text" width="68%" height={14} />
              </Box>
              <Skeleton
                variant="rounded"
                width={44}
                height={24}
                sx={styles.pill}
              />
            </Box>
          )}
          {variant === "detail" && (
            <Box sx={styles.detailRow}>
              <Skeleton variant="text" width="38%" height={16} />
              <Skeleton variant="text" width="32%" height={16} />
            </Box>
          )}
        </Fragment>
      ))}
    </Card>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  cardCompact: {
    p: 2,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  cardAccount: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  cardPreference: {
    display: "flex",
    flexDirection: "column",
  },
  cardDetail: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  compactRow: {
    display: "flex",
    alignItems: "center",
    gap: 2.5,
    px: 2,
    py: 2,
  },
  accountRow: {
    display: "flex",
    alignItems: "center",
    gap: 2.5,
    py: 1.5,
  },
  preferenceRow: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    px: 3.5,
    py: 3,
  },
  detailRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  meta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
