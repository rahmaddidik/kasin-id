"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { AccountBadge } from "@/components/atoms/AccountBadge";
import { AccountColorSwatch } from "@/components/atoms/AccountColorSwatch";
import { ACCOUNT_BADGE_COLOR_OPTIONS } from "@/constants/assets";
import type { AccountBadgeColor } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AccountBadgeColorPickerProps {
  value: AccountBadgeColor;
  shortCode: string;
  onChange: (color: AccountBadgeColor) => void;
}
// #endregion

// #region MAIN RENDER
export const AccountBadgeColorPicker = ({
  value,
  shortCode,
  onChange,
}: AccountBadgeColorPickerProps) => (
  <Box sx={styles.colorSection}>
    <Typography variant="labelMedium" color="textSecondary">
      Warna Avatar
    </Typography>
    <Box sx={styles.colorRow}>
      <AccountBadge tone={value} aria-hidden={true}>
        {shortCode.trim().toUpperCase().slice(0, 4) || "AC"}
      </AccountBadge>
      <Box sx={styles.swatchList}>
        {ACCOUNT_BADGE_COLOR_OPTIONS.map((option) => (
          <AccountColorSwatch
            key={option.key}
            tone={option.key}
            label={option.label}
            selected={value === option.key}
            onClick={() => onChange(option.key)}
          />
        ))}
      </Box>
    </Box>
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  colorSection: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  colorRow: {
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  swatchList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
});
// #endregion
