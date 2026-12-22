"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ListItemButton from "@mui/material/ListItemButton";
import Typography from "@mui/material/Typography";
import { Check } from "lucide-react";
import { AccountBadge } from "@/components/atoms/AccountBadge";
import { StatusPill } from "@/components/atoms/StatusPill";
import { BottomSheetFooter } from "@/components/organisms/BottomSheet";
import { DEFAULT_BADGE_COLOR_BY_KIND } from "@/constants/assets";
import type { Account } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface TransferAccountPickerProps {
  mode: "pick-source" | "pick-target";
  accounts: Account[];
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
  onConfirm: () => void;
}
// #endregion

// #region MAIN RENDER
export const TransferAccountPicker = ({
  mode,
  accounts,
  selectedAccountId,
  onSelectAccount,
  onConfirm,
}: TransferAccountPickerProps) => {
  const isSourceMode = mode === "pick-source";

  return (
    <Box sx={styles.root}>
      <Box sx={styles.accountList}>
        {accounts.map((acc) => {
          const isSelected = acc.id === selectedAccountId;
          const badgeColor =
            acc.badgeColor ?? DEFAULT_BADGE_COLOR_BY_KIND[acc.kind];
          return (
            <ListItemButton
              key={acc.id}
              onClick={() => onSelectAccount(acc.id)}
              component="button"
              type="button"
              nativeButton
              selected={isSelected}
              aria-pressed={isSelected}
              data-variant="outlined"
              data-tone={isSourceMode ? "info" : "success"}
            >
              <AccountBadge tone={badgeColor}>{acc.shortCode}</AccountBadge>
              <Box sx={styles.accMeta}>
                <Typography variant="body2Semibold">{acc.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Saldo: {formatRupiah(acc.balance)}
                </Typography>
              </Box>
              {isSelected ? (
                <StatusPill
                  label={isSourceMode ? "Sumber" : "Tujuan"}
                  tone={isSourceMode ? "info" : "success"}
                />
              ) : (
                <Typography variant="labelSemibold" color="primary.main">
                  Pilih
                </Typography>
              )}
            </ListItemButton>
          );
        })}
      </Box>

      <BottomSheetFooter>
        <Button
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          startIcon={<Check size={18} />}
          onClick={onConfirm}
        >
          Gunakan Akun Terpilih
        </Button>
      </BottomSheetFooter>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  accountList: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  accMeta: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
});
// #endregion
