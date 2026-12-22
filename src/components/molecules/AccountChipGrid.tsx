"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import type { Account } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AccountChipGridProps {
  accounts: readonly Account[];
  selectedId: string;
  onSelect: (accountId: string) => void;
}
// #endregion

// #region MAIN RENDER
export const AccountChipGrid = ({
  accounts,
  selectedId,
  onSelect,
}: AccountChipGridProps) => (
  <Box sx={styles.chipWrapRow}>
    {accounts.map((acc) => {
      const selected = selectedId === acc.id;
      const label = acc.name.trim() || acc.shortCode;
      return (
        <ChoiceChip
          key={acc.id}
          selected={selected}
          tone="warning"
          shape="rounded"
          onClick={() => onSelect(acc.id)}
          label={label}
        />
      );
    })}
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  chipWrapRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 2,
  },
});
// #endregion
