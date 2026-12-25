"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Skeleton from "@mui/material/Skeleton";
import { SkeletonPageHeader } from "@/components/molecules/SkeletonPageHeader";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ChatSkeletonProps {
  includeChrome?: boolean;
}

const ROOM_KEYS = ["family", "private"] as const;
// #endregion

// #region MAIN RENDER
export const ChatSkeleton = ({ includeChrome = false }: ChatSkeletonProps) => {
  const body = (
    <>
      <Box sx={styles.context}>
        <Skeleton
          variant="rounded"
          width={sizeTokens.iconSizeSmall}
          height={sizeTokens.iconSizeSmall}
        />
        <Box sx={styles.name}>
          <Skeleton variant="text" width={120} height={18} />
        </Box>
        <Skeleton variant="text" width={108} height={14} />
      </Box>
      <Divider sx={styles.divider} />
      <Box sx={styles.stack}>
        <Box sx={styles.heading}>
          <Skeleton variant="text" width={164} height={26} />
          <Skeleton variant="text" width={232} height={16} />
        </Box>
        {ROOM_KEYS.map((key) => (
          <Card key={key}>
            <Box sx={styles.row}>
              <Skeleton
                variant="rounded"
                width={sizeTokens.avatarSize}
                height={sizeTokens.avatarSize}
                sx={styles.iconTile}
              />
              <Box sx={styles.copy}>
                <Skeleton variant="text" width="48%" height={20} />
                <Skeleton variant="text" width="88%" height={15} />
                <Skeleton variant="text" width="60%" height={15} />
              </Box>
              <Skeleton
                variant="rounded"
                width={sizeTokens.iconSize}
                height={sizeTokens.iconSize}
              />
            </Box>
          </Card>
        ))}
        <Box sx={styles.row}>
          <Skeleton
            variant="rounded"
            width={sizeTokens.iconSize}
            height={sizeTokens.iconSize}
          />
          <Box sx={styles.copy}>
            <Skeleton variant="text" width={148} height={18} />
          </Box>
          <Skeleton
            variant="rounded"
            width={sizeTokens.iconSize}
            height={sizeTokens.iconSize}
          />
        </Box>
        <Divider sx={styles.separator} />
        <Box sx={styles.heading}>
          <Skeleton variant="text" width={124} height={20} />
          <Skeleton variant="text" width="96%" height={15} />
          <Skeleton variant="text" width="84%" height={15} />
          <Skeleton variant="text" width="68%" height={15} />
        </Box>
        <Card sx={styles.quota}>
          <Skeleton
            variant="rounded"
            width={sizeTokens.iconSize}
            height={sizeTokens.iconSize}
          />
          <Box sx={styles.copy}>
            <Skeleton variant="text" width={140} height={18} />
          </Box>
          <Skeleton variant="text" width={54} height={18} />
        </Card>
      </Box>
    </>
  );

  if (!includeChrome) {
    return <Box sx={styles.root}>{body}</Box>;
  }

  return (
    <Box sx={styles.root}>
      <SkeletonPageHeader title="Tanya AI" showBack />
      {body}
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
    pb: (theme) => `max(${theme.spacing(4)}, env(safe-area-inset-bottom))`,
    flex: 1,
  },
  context: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  divider: {
    mx: -4,
  },
  stack: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
    flex: 1,
  },
  heading: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
    my: 3,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    py: 4,
    px: 3.5,
  },
  iconTile: {
    borderRadius: `${radiusTokens.md}px`,
    flexShrink: 0,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.75,
  },
  separator: {
    my: 2,
  },
  quota: {
    display: "flex",
    alignItems: "center",
    gap: 3,
    p: 4,
    mt: "auto",
    flexShrink: 0,
  },
});
// #endregion
