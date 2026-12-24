"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { Fragment } from "react";
import { SkeletonListCard } from "@/components/molecules/SkeletonListCard";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AccountSkeletonProps {
  includeChrome?: boolean;
}

const DETAIL_KEYS = ["d1", "d2", "d3"] as const;
// #endregion

// #region MAIN RENDER
export const AccountSkeleton = ({
  includeChrome = false,
}: AccountSkeletonProps) => {
  const body = (
    <>
      <Card>
        <Box sx={styles.heroBanner}>
          <Box sx={styles.heroText}>
            <Skeleton variant="text" width={128} height={18} />
            <Box sx={styles.balance}>
              <Skeleton variant="text" width={68} height={14} />
              <Skeleton variant="rounded" width={156} height={28} />
            </Box>
          </Box>
          <Skeleton variant="rounded" width={40} height={40} />
        </Box>
        <Box sx={styles.details}>
          {DETAIL_KEYS.map((key, index) => (
            <Fragment key={key}>
              {index > 0 && <Divider />}
              <Box sx={styles.detailRow}>
                <Skeleton variant="text" width="44%" height={16} />
                <Skeleton variant="text" width="28%" height={16} />
              </Box>
            </Fragment>
          ))}
        </Box>
      </Card>

      <Box sx={styles.preferences}>
        <Skeleton variant="text" width={108} height={24} />
        <SkeletonListCard variant="preference" rows={4} withDividers />
        <Box sx={styles.captionWrap}>
          <Skeleton variant="text" width={180} height={16} />
        </Box>
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.chromeRoot}>
      <SkeletonPageHeader title="Akun & Pengaturan" showBack />
      <Box sx={styles.profile}>
        <Skeleton variant="circular" width={48} height={48} />
        <Box sx={styles.profileDetails}>
          <Box sx={styles.nameRow}>
            <Skeleton variant="text" width={144} height={24} />
            <Skeleton
              variant="rounded"
              width={64}
              height={22}
              sx={styles.pill}
            />
          </Box>
          <Skeleton variant="text" width={180} height={16} />
        </Box>
      </Box>
      <Box sx={styles.contentStack}>{body}</Box>
      <Skeleton
        variant="rounded"
        width="100%"
        height={sizeTokens.controlHeight}
        sx={styles.logout}
      />
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  chromeRoot: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    pb: 4,
  },
  contentStack: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  profile: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    pt: 1,
  },
  profileDetails: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  nameRow: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  heroBanner: {
    bgcolor: "grey.50",
    borderBottom: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 3,
    p: 4,
  },
  heroText: {
    flex: 1,
    minWidth: 0,
  },
  balance: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    mt: 2,
  },
  details: {
    px: 4,
    py: 1,
  },
  detailRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 2,
    py: 3,
  },
  preferences: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  captionWrap: {
    display: "flex",
    justifyContent: "center",
  },
  logout: {
    mt: 3,
  },
});
// #endregion
