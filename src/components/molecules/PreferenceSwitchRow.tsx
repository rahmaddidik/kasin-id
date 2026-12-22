"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface PreferenceSwitchRowProps {
  label: string;
  description?: string;
  icon?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}
// #endregion

// #region MAIN RENDER
export function PreferenceSwitchRow({
  label,
  description,
  icon,
  checked,
  disabled,
  onChange,
}: PreferenceSwitchRowProps) {
  return (
    <Box sx={styles.row}>
      {icon}
      <Box sx={styles.text}>
        <Typography variant="body2Semibold">{label}</Typography>
        {description && (
          <Typography variant="caption" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      <Switch
        checked={checked}
        disabled={disabled}
        slotProps={{ input: { "aria-label": label } }}
        onChange={(_, value) => onChange(value)}
      />
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  row: { display: "flex", alignItems: "center", gap: 3, px: 3.5, py: 3 },
  text: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
});
// #endregion
