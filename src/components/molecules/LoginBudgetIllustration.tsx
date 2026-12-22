// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { ChartPie, PiggyBank, Sparkles } from "lucide-react";
import { CATEGORY_GROUPS } from "@/constants/categories";
import {
  elevationTokens,
  gradientTokens,
  radiusTokens,
  sizeTokens,
} from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const budgetSegments = [
  { key: "operasional", percentage: 60 },
  { key: "cicilan", percentage: 15 },
  { key: "pendidikan", percentage: 10 },
  { key: "saving", percentage: 15 },
] as const;

export function LoginBudgetIllustration() {
  return (
    <Box sx={styles.illustration} aria-hidden="true" data-login-illustration="">
      <Box sx={styles.ambientCircle} />
      <Card sx={styles.budget}>
        <Box sx={styles.row}>
          <Box sx={styles.budgetIcon}>
            <ChartPie size={sizeTokens.iconSizeSmall} />
          </Box>
          <Box sx={styles.budgetText}>
            <Typography variant="body2Semibold" color="textSecondary">
              Contoh budget bulanan
            </Typography>
            <Typography variant="metric">Rp8.000.000</Typography>
          </Box>
        </Box>
        <Box sx={styles.bar}>
          {budgetSegments.map(({ key, percentage }) => (
            <Box
              key={key}
              sx={{ flex: percentage, bgcolor: `category.${key}.bar` }}
            />
          ))}
        </Box>
        <Box sx={styles.legend}>
          {budgetSegments.map(({ key }) => (
            <Box key={key} sx={styles.legendItem}>
              <Box sx={[styles.dot, { bgcolor: `category.${key}.bar` }]} />
              <Typography variant="body2" color="textSecondary">
                {CATEGORY_GROUPS[key].label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Card>
      <Box sx={styles.sparkle}>
        <Sparkles size={sizeTokens.iconSize} />
      </Box>
      <Card sx={styles.saving}>
        <Box sx={styles.savingIcon}>
          <PiggyBank size={sizeTokens.iconSizeSmall} />
        </Box>
        <Box>
          <Typography variant="body2" color="success">
            Saving keluarga
          </Typography>
          <Typography variant="subtitle2">Rp1.200.000</Typography>
        </Box>
      </Card>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  illustration: {
    position: "relative",
    height: (theme) => theme.spacing(81),
    overflow: "hidden",
    background: gradientTokens.loginBudget,
    borderRadius: `${radiusTokens.xl}px`,
    "&::before, &::after": {
      content: '""',
      position: "absolute",
      border: "1px solid",
      borderColor: "background.paper",
      borderRadius: "50%",
      opacity: 0.75,
      pointerEvents: "none",
    },
    "&::before": { width: 318, height: 318, top: -68, left: "44%" },
    "&::after": { width: 252, height: 252, top: -35, left: "54%" },
    "@media (max-width: 359px)": { height: 284 },
  },
  ambientCircle: {
    position: "absolute",
    width: 160,
    height: 160,
    bottom: 4,
    left: -60,
    borderRadius: "50%",
    bgcolor: "brand.pinkSoft",
  },
  budget: {
    position: "absolute",
    zIndex: 1,
    top: (theme) => theme.spacing(12.5),
    left: (theme) => theme.spacing(6),
    right: (theme) => theme.spacing(6),
    minHeight: (theme) => theme.spacing(46.5),
    display: "grid",
    alignContent: "start",
    gap: 4,
    p: 4.5,
    border: 0,
    borderRadius: `${radiusTokens.xl}px`,
    boxShadow: elevationTokens.level1,
    "@media (max-width: 359px)": { top: 38, left: 16, right: 16, px: 3.5 },
  },
  row: { display: "flex", gap: 3, alignItems: "flex-start" },
  budgetText: { display: "grid", minWidth: 0 },
  budgetIcon: {
    bgcolor: "brand.pinkWash",
    color: "text.secondary",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    width: sizeTokens.avatarSize,
    height: sizeTokens.avatarSize,
    borderRadius: `${radiusTokens.md}px`,
  },
  bar: {
    display: "flex",
    gap: 0.75,
    height: (theme) => theme.spacing(2.75),
    overflow: "hidden",
    borderRadius: `${radiusTokens.sm}px`,
  },
  legend: { display: "grid", gridTemplateColumns: "1fr 1fr", rowGap: 1.75 },
  legendItem: { display: "flex", gap: 1.75, alignItems: "center" },
  dot: {
    width: (theme) => theme.spacing(1.75),
    height: (theme) => theme.spacing(1.75),
    borderRadius: "50%",
    flexShrink: 0,
  },
  saving: {
    position: "absolute",
    zIndex: 2,
    top: (theme) => theme.spacing(52.5),
    right: (theme) => theme.spacing(7),
    width: (theme) => theme.spacing(50.25),
    minHeight: (theme) => theme.spacing(17.75),
    display: "flex",
    alignItems: "center",
    gap: 2.5,
    px: 3,
    py: 2,
    borderColor: "category.saving.border",
    boxShadow: elevationTokens.level1,
    "@media (max-width: 359px)": { top: 198, right: 16 },
  },
  savingIcon: {
    bgcolor: "success.light",
    color: "success.main",
    display: "grid",
    placeItems: "center",
    width: sizeTokens.controlHeightSmall,
    height: sizeTokens.controlHeightSmall,
    borderRadius: `${radiusTokens.md}px`,
    flexShrink: 0,
  },
  sparkle: {
    position: "absolute",
    top: 257,
    left: 41,
    color: "primary.main",
    "@media (max-width: 359px)": { top: 236, left: 24 },
  },
});
// #endregion
