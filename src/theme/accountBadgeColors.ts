import type { Theme } from "@mui/material/styles";
import type { AccountBadgeColor } from "@/types/domain";

export const getAccountBadgeColors = (
  theme: Theme,
  tone: AccountBadgeColor,
) => {
  const { category, brand, primary, grey, text, divider } = theme.palette;
  const colors = {
    blue: category.operasional,
    amber: category.pendidikan,
    green: category.saving,
    rose: category.cicilan,
    pink: { bg: brand.pinkWash, text: primary.dark, border: brand.babyPink },
    purple: { bg: brand.aiBg, text: brand.aiText, border: brand.aiBorder },
    neutral: { bg: grey[100], text: text.secondary, border: divider },
  }[tone];

  return {
    backgroundColor: colors.bg,
    color: colors.text,
    borderColor: colors.border,
  };
};
