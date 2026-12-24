"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { Fragment } from "react";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface HouseholdInvitationsSkeletonProps {
  includeChrome?: boolean;
}

const INVITE_KEYS = ["v1", "v2"] as const;
// #endregion

// #region MAIN RENDER
export const HouseholdInvitationsSkeleton = ({
  includeChrome = false,
}: HouseholdInvitationsSkeletonProps) => {
  const listCard = (
    <Card sx={styles.card}>
      {INVITE_KEYS.map((key, index) => (
        <Fragment key={key}>
          {index > 0 && <Divider />}
          <Box sx={styles.row}>
            <Skeleton variant="text" width="68%" height={18} />
            <Box sx={styles.actions}>
              <Skeleton
                variant="rounded"
                width={84}
                height={24}
                sx={styles.pill}
              />
              <Box sx={styles.actionButtons}>
                <Skeleton variant="text" width={80} height={24} />
                <Skeleton variant="text" width={48} height={24} />
              </Box>
            </Box>
          </Box>
        </Fragment>
      ))}
    </Card>
  );

  if (!includeChrome) {
    return listCard;
  }

  return (
    <Box sx={styles.root}>
      <SkeletonPageHeader title="Undangan keluarga" showBack />
      <Card sx={styles.card}>
        <Skeleton variant="text" width={180} height={24} />
        <Skeleton variant="text" width="88%" height={16} />
        <Box sx={styles.form}>
          <Skeleton
            variant="rounded"
            width="100%"
            height={sizeTokens.controlHeight}
          />
          <Skeleton
            variant="rounded"
            width="100%"
            height={sizeTokens.controlHeightMedium}
          />
        </Box>
      </Card>
      <Skeleton variant="text" width={136} height={20} />
      {listCard}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    pb: 4,
  },
  card: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    p: 4,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  row: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  actions: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  actionButtons: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
