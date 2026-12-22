"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { AccountBadge } from "@/components/atoms/AccountBadge";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { StatusPill } from "@/components/atoms/StatusPill";
import { DEFAULT_BADGE_COLOR_BY_KIND } from "@/constants/assets";
import type { Account, AccountBadgeColor } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AccountBadgeRowProps {
  account: Account;
  masked?: boolean;
  onClick?: () => void;
}
// #endregion

// #region MAIN RENDER
const resolveBadgeColor = (account: Account): AccountBadgeColor =>
  account.badgeColor ?? DEFAULT_BADGE_COLOR_BY_KIND[account.kind];

export const AccountBadgeRow = ({
  account,
  masked = false,
  onClick,
}: AccountBadgeRowProps) => {
  const paletteKey = resolveBadgeColor(account);
  const subtitleLabel =
    account.subtitle ||
    (account.kind === "other" ? "Belum dikategorikan" : "Akun aset");

  return (
    <ListItemButton
      onClick={onClick}
      component="button"
      type="button"
      nativeButton
      disabled={!onClick}
    >
      <AccountBadge tone={paletteKey}>{account.shortCode}</AccountBadge>
      <Box sx={styles.meta}>
        <Box sx={styles.titleLine}>
          <Typography variant="body2Semibold" noWrap sx={styles.titleText}>
            {account.name}
          </Typography>
          {!account.includeInNetWorth && (
            <Box component="span" sx={styles.statusSlot}>
              <StatusPill label="Non-NW" tone="neutral" size="sm" />
            </Box>
          )}
        </Box>
        <Typography variant="caption" color="text.secondary" noWrap>
          {subtitleLabel}
        </Typography>
      </Box>
      <AmountDisplay
        amount={account.balance}
        variant="body2Semibold"
        masked={masked}
      />
    </ListItemButton>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  meta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  titleLine: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    minWidth: 0,
  },
  titleText: {
    flex: "0 1 auto",
    minWidth: 0,
  },
  statusSlot: {
    flexShrink: 0,
    display: "inline-flex",
  },
});
// #endregion
