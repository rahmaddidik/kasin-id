"use client";

// #region IMPORT
import IconButton from "@mui/material/IconButton";
import { styled } from "@mui/material/styles";
import { Check } from "lucide-react";
import { radiusTokens, sizeTokens } from "@/theme";
import { getAccountBadgeColors } from "@/theme/accountBadgeColors";
import type { AccountBadgeColor } from "@/types/domain";

// #endregion

// #region INTERFACE
interface AccountColorSwatchProps {
  tone: AccountBadgeColor;
  selected: boolean;
  label: string;
  onClick: () => void;
}
// #endregion

// #region MAIN RENDER
export const AccountColorSwatch = ({
  tone,
  selected,
  label,
  onClick,
}: AccountColorSwatchProps) => (
  <SwatchButton
    size="small"
    type="button"
    tone={tone}
    aria-label={label}
    aria-pressed={selected}
    onClick={onClick}
  >
    {selected && <Check size={14} />}
  </SwatchButton>
);
// #endregion

// #region STYLES
const SwatchButton = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== "tone",
})<{ tone: AccountBadgeColor }>(({ theme, tone }) => ({
  width: sizeTokens.avatarSize,
  height: sizeTokens.avatarSize,
  borderRadius: radiusTokens.full,
  border: "1.5px solid",
  ...getAccountBadgeColors(theme, tone),
  "&:hover": getAccountBadgeColors(theme, tone),
  "&[aria-pressed='true']": {
    boxShadow: `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 3.5px currentColor`,
  },
  "&.Mui-focusVisible": {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: 4,
  },
}));
// #endregion
