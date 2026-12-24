"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";
import { elevationTokens, radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SkeletonHeroCardProps {
  showAccessory?: boolean;
  accessoryWidth?: number;
  amountWidth?: number | string;
  children?: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const SkeletonHeroCard = ({
  showAccessory = false,
  accessoryWidth = 88,
  amountWidth = "62%",
  children,
}: SkeletonHeroCardProps) => (
  <HeroCardShell>
    <Box sx={styles.content}>
      <Box sx={styles.header}>
        <Skeleton variant="text" width="48%" height={16} />
        {showAccessory && (
          <Skeleton
            variant="rounded"
            width={accessoryWidth}
            height={26}
            sx={styles.pill}
          />
        )}
      </Box>
      <Skeleton variant="rounded" width={amountWidth} height={36} />
      {children}
    </Box>
  </HeroCardShell>
);
// #endregion

// #region STYLES
const HeroCardShell = styled(Card)(() => ({
  boxShadow: elevationTokens.level1,
}));

const styles = generateSxStyle({
  content: {
    p: 4,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 2,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  pill: {
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
