import { createTheme, type Theme } from "@mui/material/styles";
import { components } from "./components";
import { palette } from "./palette";
import { elevationTokens, radiusTokens } from "./tokens";
import { typography } from "./typography";

export type AppTheme = Theme;

const baseTheme = createTheme();

export const theme: AppTheme = createTheme({
  palette,
  typography,
  components,
  spacing: 4,
  shape: { borderRadius: radiusTokens.md },
  breakpoints: {
    values: { xs: 0, sm: 600, md: 900, lg: 1280, xl: 1536 },
  },
  shadows: baseTheme.shadows.map((shadow, index) => {
    if (index === 1) return elevationTokens.level1;
    if (index === 2) return elevationTokens.level2;
    if (index === 4) return elevationTokens.level4;
    return shadow;
  }) as Theme["shadows"],
});
