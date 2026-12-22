"use client";

// #region IMPORT
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface DialogConfirmProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmColor?:
    | "primary"
    | "secondary"
    | "error"
    | "warning"
    | "info"
    | "success";
  submitting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}
// #endregion

// #region MAIN RENDER
export const DialogConfirm = ({
  open,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  confirmColor = "error",
  submitting = false,
  onClose,
  onConfirm,
}: DialogConfirmProps) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
    </DialogContent>
    <DialogActions sx={styles.actions}>
      <Button variant="text" color="neutral" onClick={onClose}>
        {cancelLabel}
      </Button>
      <Button
        variant="contained"
        color={confirmColor}
        loading={submitting}
        onClick={onConfirm}
      >
        {confirmLabel}
      </Button>
    </DialogActions>
  </Dialog>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  actions: {
    px: 6,
    pb: 5,
    gap: 2,
  },
});
// #endregion
