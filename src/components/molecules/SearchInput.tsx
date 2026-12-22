"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SearchInputProps {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  endSlot?: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const SearchInput = ({
  value,
  placeholder = "Cari...",
  onChange,
  endSlot,
}: SearchInputProps) => (
  <Box sx={styles.container}>
    <Box sx={styles.iconWrap}>
      <Search size={14} />
    </Box>
    <InputBase
      fullWidth
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      sx={styles.input}
    />
    {endSlot}
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    width: "100%",
    height: sizeTokens.controlHeight,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    pl: 3,
    pr: 0.75,
    display: "flex",
    alignItems: "center",
    gap: 2,
    transition: "border-color 150ms ease, background-color 150ms ease",
    "&:focus-within": {
      borderColor: "brand.pink",
      bgcolor: "background.paper",
    },
  },
  iconWrap: {
    display: "flex",
    alignItems: "center",
    color: "text.secondary",
    flexShrink: 0,
  },
  input: {
    typography: "body1",
    color: "text.primary",
    "& input": {
      p: 0,
    },
    "& input::placeholder": {
      color: "text.disabled",
      opacity: 1,
    },
  },
});
// #endregion
