"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AmountPresetOption {
  label: string;
  amount: number;
}

export interface AmountPresetChipsProps {
  options: readonly AmountPresetOption[];
  activeAmount: number;
  onSelect: (amount: number) => void;
}
// #endregion

// #region MAIN RENDER
export const AmountPresetChips = ({
  options,
  activeAmount,
  onSelect,
}: AmountPresetChipsProps) => (
  <Box sx={styles.row}>
    {options.map((preset) => {
      const selected = activeAmount === preset.amount;
      return (
        <ChoiceChip
          key={preset.label}
          selected={selected}
          size="small"
          onClick={() => onSelect(preset.amount)}
          label={preset.label}
        />
      );
    })}
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  row: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
});
// #endregion
