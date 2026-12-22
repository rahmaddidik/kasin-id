"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import type { ReactNode } from "react";
import { radiusTokens, sizeTokens } from "@/theme";
import { getAccountBadgeColors } from "@/theme/accountBadgeColors";
import type { AccountBadgeColor } from "@/types/domain";

// #endregion

// #region INTERFACE
interface AccountBadgeProps {
  tone: AccountBadgeColor;
  children: ReactNode;
  "aria-hidden"?: boolean;
}
// #endregion

// #region MAIN RENDER
export const AccountBadge = ({ tone, ...props }: AccountBadgeProps) => (
  <Badge tone={tone} {...props} />
);
// #endregion

// #region STYLES
const Badge = styled(Box, {
  shouldForwardProp: (prop) => prop !== "tone",
})<Pick<AccountBadgeProps, "tone">>(({ theme, tone }) => ({
  ...theme.typography.labelSemibold,
  width: sizeTokens.avatarSize,
  height: sizeTokens.accountBadgeHeight,
  borderRadius: radiusTokens.sm,
  border: "1px solid",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  ...getAccountBadgeColors(theme, tone),
}));
// #endregion
