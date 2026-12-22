"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { keyframes } from "@mui/system";
import { RefreshCw } from "lucide-react";
import { elevationTokens, radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PullToRefreshIndicatorProps {
  pullDistance: number;
  progress: number;
  isPulling: boolean;
  isRefreshing: boolean;
  isReady: boolean;
}

const spinKeyframes = keyframes`
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
`;
// #endregion

// #region MAIN RENDER
export const PullToRefreshIndicator = ({
  pullDistance,
  progress,
  isPulling,
  isRefreshing,
  isReady,
}: PullToRefreshIndicatorProps) => {
  const isActive = isReady || isRefreshing;
  const label = isRefreshing
    ? "Memperbarui data..."
    : isReady
      ? "Lepas untuk menyegarkan"
      : "Tarik untuk memuat ulang";

  return (
    <Box
      aria-live="polite"
      sx={[
        styles.root,
        isPulling ? styles.noTransition : styles.smoothTransition,
        {
          transform: `translate3d(0, ${Math.max(pullDistance - 44, -48)}px, 0)`,
          opacity: isRefreshing ? 1 : Math.min(progress * 1.15, 1),
        },
      ]}
    >
      <Box sx={[styles.pill, isActive ? styles.pillActive : null]}>
        <Box
          sx={[
            styles.iconWrap,
            isActive ? styles.iconActive : styles.iconIdle,
            isRefreshing
              ? styles.iconSpin
              : { transform: `rotate(${Math.round(progress * 270)}deg)` },
          ]}
        >
          <RefreshCw size={15} />
        </Box>
        <Typography
          variant="caption"
          color={isActive ? "primary.main" : "text.secondary"}
        >
          {label}
        </Typography>
      </Box>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
    zIndex: 10,
  },
  noTransition: {
    transition: "none",
  },
  smoothTransition: {
    transition:
      "transform 340ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
  },
  pill: {
    bgcolor: "background.paper",
    border: 1,
    borderColor: "divider",
    boxShadow: elevationTokens.level1,
    borderRadius: `${radiusTokens.pill}px`,
    px: 3,
    py: 1.25,
    display: "flex",
    alignItems: "center",
    gap: 1.5,
  },
  pillActive: {
    borderColor: "brand.babyPink",
  },
  iconWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  iconIdle: {
    color: "text.secondary",
  },
  iconActive: {
    color: "primary.main",
  },
  iconSpin: {
    animation: `${spinKeyframes} 750ms linear infinite`,
  },
});
// #endregion
