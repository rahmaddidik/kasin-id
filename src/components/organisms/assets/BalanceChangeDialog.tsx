"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface BalanceChangeDialogProps {
  open: boolean;
  accountName: string;
  previousBalance: number;
  nextBalance: number;
  submitting?: boolean;
  onClose: () => void;
  onRecordAsTransaction: () => void;
  onSaveBalanceOnly: () => void;
}
// #endregion

// #region MAIN RENDER
export const BalanceChangeDialog = ({
  open,
  accountName,
  previousBalance,
  nextBalance,
  submitting = false,
  onClose,
  onRecordAsTransaction,
  onSaveBalanceOnly,
}: BalanceChangeDialogProps) => {
  const delta = nextBalance - previousBalance;
  const isDecrease = delta < 0;
  const txLabel = isDecrease ? "pengeluaran" : "pemasukan";
  const formattedDelta = `${isDecrease ? "-" : "+"}${formatRupiah(Math.abs(delta))}`;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Catat sebagai Transaksi?</DialogTitle>
      <DialogContent>
        <Box sx={styles.content}>
          <Typography variant="body2" color="text.secondary">
            Saldo <strong>{accountName}</strong> berubah dari{" "}
            {formatRupiah(previousBalance)} menjadi {formatRupiah(nextBalance)}{" "}
            (
            <Typography
              component="span"
              variant="body2Semibold"
              color={isDecrease ? "error" : "success"}
            >
              {formattedDelta}
            </Typography>
            ).
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Apakah perubahan ini ingin dicatat sebagai transaksi {txLabel}, atau
            langsung ubah saldo saja?
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={styles.actions}>
        <Button
          variant="contained"
          color="primary"
          fullWidth
          loading={submitting}
          onClick={onRecordAsTransaction}
        >
          Catat sebagai Transaksi
        </Button>
        <Button
          variant="outlined"
          color="neutral"
          fullWidth
          loading={submitting}
          onClick={onSaveBalanceOnly}
        >
          Simpan Tanpa Transaksi
        </Button>
        <Button
          variant="text"
          color="neutral"
          fullWidth
          disabled={submitting}
          onClick={onClose}
        >
          Batal
        </Button>
      </DialogActions>
    </Dialog>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  content: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  actions: {
    px: 6,
    pb: 5,
    pt: 2,
    flexDirection: "column",
    gap: 1.5,
    "& > :not(style) ~ :not(style)": {
      ml: 0,
    },
  },
});
// #endregion
