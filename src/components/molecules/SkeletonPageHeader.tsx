"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import { PageHeader } from "@/components/molecules/PageHeader";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SkeletonPageHeaderProps {
  title?: string;
  showBack?: boolean;
  variant?: "brand" | "main" | "subpage";
  showRightPill?: boolean;
  showRightIcon?: boolean;
  extraActionCount?: number;
}

const ACTION_KEYS = ["a1", "a2", "a3"] as const;
// #endregion

// #region MAIN RENDER
export const SkeletonPageHeader = ({
  title,
  showBack = false,
  variant = "subpage",
  showRightPill = false,
  showRightIcon = false,
  extraActionCount = 0,
}: SkeletonPageHeaderProps) => {
  const leftSlot =
    variant === "brand" ? (
      <Box sx={styles.brandLeft}>
        <Skeleton variant="rounded" width={32} height={32} />
        <Box sx={styles.brandText}>
          <Skeleton variant="text" width={82} height={18} />
          <Skeleton variant="text" width={116} height={14} />
        </Box>
      </Box>
    ) : (
      <Box sx={styles.subpageLeft}>
        {showBack && variant === "subpage" && (
          <Skeleton variant="rounded" width={24} height={24} />
        )}
        {title ? (
          <Typography variant="h3" noWrap>
            {title}
          </Typography>
        ) : (
          <Skeleton
            variant="rounded"
            width={variant === "main" ? 120 : 140}
            height={22}
          />
        )}
      </Box>
    );

  const rightSlot =
    variant === "brand" || variant === "main" ? (
      <Box sx={styles.mainRight}>
        {variant === "brand" && (
          <Skeleton variant="circular" width={28} height={28} />
        )}
        {ACTION_KEYS.slice(0, extraActionCount).map((key) => (
          <Skeleton key={key} variant="circular" width={28} height={28} />
        ))}
        <Skeleton variant="circular" width={28} height={28} />
        <Skeleton
          variant="circular"
          width={sizeTokens.avatarSize}
          height={sizeTokens.avatarSize}
        />
      </Box>
    ) : showRightPill ? (
      <Skeleton variant="rounded" width={84} height={26} sx={styles.pill} />
    ) : showRightIcon ? (
      <Skeleton variant="circular" width={28} height={28} />
    ) : undefined;

  return <PageHeader leftSlot={leftSlot} rightSlot={rightSlot} />;
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  brandLeft: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  brandText: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  subpageLeft: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    minWidth: 0,
  },
  mainRight: {
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
  pill: {
    borderRadius: "999px",
  },
});
// #endregion
