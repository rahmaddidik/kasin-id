"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { elevationTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SkeletonAuthFrameProps {
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const SkeletonAuthFrame = ({ children }: SkeletonAuthFrameProps) => (
  <Box sx={styles.viewport}>
    <Box sx={styles.deviceShell}>{children}</Box>
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  viewport: {
    position: "fixed",
    inset: 0,
    width: "100%",
    height: "100%",
    overflow: "hidden",
    bgcolor: { xs: "background.paper", sm: "grey.100" },
    display: "flex",
    justifyContent: "center",
  },
  deviceShell: {
    position: "relative",
    width: "100%",
    maxWidth: sizeTokens.mobileMaxWidth,
    height: "100%",
    bgcolor: "background.paper",
    borderLeft: { xs: "none", sm: "1px solid" },
    borderRight: { xs: "none", sm: "1px solid" },
    borderColor: { sm: "divider" },
    boxShadow: { xs: "none", sm: elevationTokens.level2 },
    overflowY: "auto",
    px: 4,
    display: "flex",
    flexDirection: "column",
  },
});
// #endregion
