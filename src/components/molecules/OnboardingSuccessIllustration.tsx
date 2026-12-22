"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { Check, Sparkles } from "lucide-react";
import { elevationTokens, radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export function OnboardingSuccessIllustration() {
  return (
    <Box aria-hidden="true" sx={styles.illustration}>
      <Box sx={styles.badge}>
        <Check size={sizeTokens.controlHeight} strokeWidth={3} />
      </Box>
      <Box sx={styles.sparkle}>
        <Sparkles size={sizeTokens.iconSize} />
      </Box>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  illustration: {
    position: "relative",
    display: "grid",
    placeItems: "center",
    width: (theme) => theme.spacing(38),
    aspectRatio: "1",
    borderRadius: "50%",
    bgcolor: "category.saving.bg",
    mb: 5,
    "&::before": {
      content: '""',
      position: "absolute",
      inset: (theme) => theme.spacing(4),
      borderRadius: "50%",
      bgcolor: "category.saving.pillBg",
    },
    "@keyframes kasinSuccessBadge": {
      from: { opacity: 0, transform: "scale(.78)" },
      "75%": { opacity: 1, transform: "scale(1.06)" },
      to: { opacity: 1, transform: "scale(1)" },
    },
    "@keyframes kasinSuccessCheck": {
      from: { strokeDashoffset: 32 },
      to: { strokeDashoffset: 0 },
    },
  },
  badge: {
    position: "relative",
    display: "grid",
    placeItems: "center",
    width: (theme) => theme.spacing(23),
    aspectRatio: "1",
    borderRadius: `${radiusTokens.xl}px`,
    color: "success.contrastText",
    bgcolor: "success.main",
    border: "3px solid",
    borderColor: "background.paper",
    boxShadow: elevationTokens.level1,
    "@media (prefers-reduced-motion: no-preference)": {
      animation: "kasinSuccessBadge 360ms ease-out both",
      "& .lucide-check": {
        strokeDasharray: 32,
        animation: "kasinSuccessCheck 300ms 180ms ease-out both",
      },
    },
  },
  sparkle: {
    position: "absolute",
    top: 4,
    right: 4,
    display: "grid",
    placeItems: "center",
    width: sizeTokens.controlHeightSmall,
    aspectRatio: "1",
    borderRadius: "50%",
    bgcolor: "brand.pinkSoft",
    color: "primary.dark",
    border: "2px solid",
    borderColor: "background.paper",
  },
});
// #endregion
