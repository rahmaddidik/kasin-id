"use client";

// #region IMPORT
import MuiAlert, { type AlertColor } from "@mui/material/Alert";
import MuiSnackbar from "@mui/material/Snackbar";
import { sizeTokens } from "@/theme/tokens";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SnackbarProps {
  open: boolean;
  message: string;
  severity?: AlertColor;
  autoHideDuration?: number;
  onClose: () => void;
}
// #endregion

// #region MAIN RENDER
export const Snackbar = ({
  open,
  message,
  severity = "success",
  autoHideDuration = 4000,
  onClose,
}: SnackbarProps) => (
  <MuiSnackbar
    open={open}
    autoHideDuration={autoHideDuration}
    onClose={onClose}
    anchorOrigin={anchorOrigin}
    sx={styles.snackbar}
  >
    <MuiAlert
      severity={severity}
      variant="filled"
      onClose={onClose}
      sx={styles.alert}
    >
      {message}
    </MuiAlert>
  </MuiSnackbar>
);
// #endregion

// #region STYLES
const anchorOrigin = { vertical: "top", horizontal: "center" } as const;

const styles = generateSxStyle({
  snackbar: {
    width: "calc(100% - 32px)",
    maxWidth: sizeTokens.mobileMaxWidth - 32,
  },
  alert: {
    width: "100%",
  },
});
// #endregion
