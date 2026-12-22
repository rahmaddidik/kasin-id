// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { House } from "lucide-react";
import { brandColors, elevationTokens, radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface LogoProps {
  variant?: "landscape" | "mark";
  size?: "sm" | "md";
  subtitle?: string;
}
// #endregion

// #region MAIN RENDER
export const Logo = ({
  variant = "landscape",
  size = "md",
  subtitle,
}: LogoProps) => {
  const isSmall = size === "sm";

  return (
    <Box sx={styles.root}>
      <Box sx={isSmall ? styles.markSmall : styles.markMedium}>
        <House size={isSmall ? 18 : 20} strokeWidth={2.2} />
      </Box>
      {variant === "landscape" && (
        <Box sx={styles.textGroup}>
          <Typography variant={isSmall ? "h3" : "h2"}>Kasin.ID</Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary" noWrap>
              {subtitle}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    minWidth: 0,
  },
  markSmall: {
    width: 36,
    height: 36,
    borderRadius: `${radiusTokens.md}px`,
    background: brandColors.primaryGradient,
    color: "primary.contrastText",
    boxShadow: elevationTokens.primaryGlow,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  markMedium: {
    width: 42,
    height: 42,
    borderRadius: `${radiusTokens.md}px`,
    background: brandColors.primaryGradient,
    color: "primary.contrastText",
    boxShadow: elevationTokens.primaryGlow,
    border: "2px solid",
    borderColor: "primary.contrastText",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textGroup: {
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
  },
});
// #endregion
