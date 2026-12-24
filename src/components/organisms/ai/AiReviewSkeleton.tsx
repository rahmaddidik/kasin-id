"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AiReviewSkeletonProps {
  includeChrome?: boolean;
}

const SEGMENT_KEYS = ["s1", "s2", "s3"] as const;
const FIELD_KEYS = ["f1", "f2", "f3"] as const;
// #endregion

// #region MAIN RENDER
export const AiReviewSkeleton = ({
  includeChrome = false,
}: AiReviewSkeletonProps) => {
  const body = (
    <>
      <Card sx={styles.transcriptCard}>
        <Skeleton variant="text" width={72} height={16} />
        <Skeleton variant="text" width="92%" height={16} />
        <Skeleton variant="text" width="64%" height={16} />
      </Card>

      <Card sx={styles.editorCard}>
        <Box sx={styles.editorTop}>
          <Skeleton variant="text" width={132} height={20} />
          <Skeleton variant="rounded" width={68} height={24} sx={styles.pill} />
        </Box>
        <Box sx={styles.segmentBar}>
          {SEGMENT_KEYS.map((key) => (
            <Skeleton key={key} variant="rounded" height={36} />
          ))}
        </Box>
        <Skeleton variant="rounded" width="100%" height={68} />
        {FIELD_KEYS.map((key) => (
          <Skeleton
            key={key}
            variant="rounded"
            width="100%"
            height={sizeTokens.controlHeight}
          />
        ))}
      </Card>

      <Card sx={styles.collapsedCard}>
        <Box sx={styles.collapsedInfo}>
          <Skeleton variant="text" width="68%" height={18} />
          <Skeleton variant="text" width="84%" height={14} />
        </Box>
        <Box sx={styles.collapsedActions}>
          <Skeleton variant="text" width={68} height={18} />
          <Skeleton variant="rounded" width={54} height={32} />
        </Box>
      </Card>

      <Card sx={styles.aiBanner}>
        <Skeleton variant="circular" width={18} height={18} />
        <Skeleton variant="text" width="76%" height={14} />
      </Card>

      <Box sx={styles.footerActions}>
        <Skeleton
          variant="rounded"
          width={88}
          height={sizeTokens.controlHeight}
          sx={styles.pill}
        />
        <Skeleton
          variant="rounded"
          height={sizeTokens.controlHeight}
          sx={styles.saveBtn}
        />
      </Box>
    </>
  );

  if (!includeChrome) {
    return body;
  }

  return (
    <Box sx={styles.root}>
      <SkeletonPageHeader title="Konfirmasi AI" showBack showRightPill />
      {body}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  transcriptCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
  editorCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  editorTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  segmentBar: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
  },
  collapsedCard: {
    p: 3,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  collapsedInfo: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  collapsedActions: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  aiBanner: {
    p: 2.5,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  footerActions: {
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
    gap: 2,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
  saveBtn: {
    flex: 1,
  },
});
// #endregion
