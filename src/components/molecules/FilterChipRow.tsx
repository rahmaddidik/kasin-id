"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
}

export interface FilterChipRowProps<T extends string> {
  options: readonly FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  wrap?: boolean;
}
// #endregion

// #region MAIN RENDER
export const FilterChipRow = <T extends string>({
  options,
  value,
  onChange,
  wrap = false,
}: FilterChipRowProps<T>) => (
  <Box sx={wrap ? styles.wrapRow : styles.scrollRow}>
    {options.map((option) => {
      const active = option.value === value;
      return (
        <ChoiceChip
          key={option.value}
          selected={active}
          onClick={() => onChange(option.value)}
          label={option.label}
        />
      );
    })}
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  scrollRow: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    overflowX: "auto",
  },
  wrapRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
});
// #endregion
