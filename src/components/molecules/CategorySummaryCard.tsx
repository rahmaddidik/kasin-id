"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import { useTheme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { radiusTokens } from "@/theme";
import type { CategorySummaryItem } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface CategorySummaryCardProps {
  item: CategorySummaryItem;
  href: string;
  masked?: boolean;
}
// #endregion

// #region MAIN RENDER
export const CategorySummaryCard = ({
  item,
  href,
  masked = false,
}: CategorySummaryCardProps) => {
  const theme = useTheme();
  const catColors = theme.palette.category[item.key];
  const clampedPct = Math.min(Math.max(item.percentage, 0), 100);

  return (
    <Card sx={styles.card}>
      <CardActionArea component={Link} href={href} sx={styles.actionArea}>
        <Box sx={styles.topRow}>
          <Typography
            variant="labelSemibold"
            color={`category.${item.key}.text`}
          >
            {item.label}
          </Typography>
          <Typography
            variant="labelSemibold"
            color={`category.${item.key}.text`}
          >
            {item.percentage}%
          </Typography>
        </Box>
        <Typography variant="body2Semibold" data-amount="true">
          {formatRupiah(item.spent, { compact: true, masked })} /{" "}
          {formatRupiah(item.limit, {
            compact: true,
            masked,
            withoutPrefix: true,
          })}
        </Typography>
        <Box
          sx={{
            ...styles.track,
            bgcolor: catColors.track ?? catColors.bg,
          }}
        >
          <Box
            sx={{
              ...styles.fill,
              width: `${clampedPct}%`,
              bgcolor: catColors.bar,
            }}
          />
        </Box>
      </CardActionArea>
    </Card>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    borderRadius: `${radiusTokens.lg}px`,
  },
  actionArea: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 1.5,
  },
  topRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  track: {
    height: 6,
    width: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
  },
});
// #endregion
