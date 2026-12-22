"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";
import { radiusTokens, sizeTokens } from "@/theme/tokens";

// #endregion

// #region INTERFACE
interface PreferenceIconProps {
  tone?: "brand" | "info" | "error" | "warning" | "success" | "ai" | "neutral";
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
export function PreferenceIcon({
  tone = "brand",
  children,
}: PreferenceIconProps) {
  return (
    <IconTile tone={tone} aria-hidden="true">
      {children}
    </IconTile>
  );
}
// #endregion

// #region STYLES
const IconTile = styled(Box, { shouldForwardProp: (prop) => prop !== "tone" })<
  Required<Pick<PreferenceIconProps, "tone">>
>(({ theme, tone }) => {
  const { palette } = theme;
  const colors = {
    brand: {
      color: palette.primary.dark,
      backgroundColor: palette.brand.pinkSoft,
    },
    info: { color: palette.info.main, backgroundColor: palette.info.light },
    error: { color: palette.error.main, backgroundColor: palette.error.light },
    warning: {
      color: palette.warning.main,
      backgroundColor: palette.warning.light,
    },
    success: {
      color: palette.success.main,
      backgroundColor: palette.success.light,
    },
    ai: { color: palette.brand.aiText, backgroundColor: palette.brand.aiBg },
    neutral: {
      color: palette.text.secondary,
      backgroundColor: palette.grey[100],
    },
  };
  return {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: sizeTokens.avatarSize,
    height: sizeTokens.avatarSize,
    borderRadius: radiusTokens.md,
    ...colors[tone],
  };
});
// #endregion
