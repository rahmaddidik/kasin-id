"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Logo } from "@/components/atoms/Logo";
import { PATH } from "@/constants/paths";
import { usePrepareInvitation } from "@/hooks/queries/useInvitations";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface InvitationAcceptanceProps {
  token: string;
  errorCode?: string;
}
// #endregion

// #region MAIN RENDER
export function InvitationAcceptance({
  token,
  errorCode,
}: InvitationAcceptanceProps) {
  const prepare = usePrepareInvitation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const accept = async () => {
    setPending(true);
    setError(false);
    try {
      await prepare.mutateAsync(token);
      await signIn(
        "google",
        { callbackUrl: PATH.onboarding },
        { prompt: "select_account" },
      );
    } catch {
      setError(true);
      setPending(false);
    }
  };
  const errorMessage =
    errorCode === "email-mismatch"
      ? "Gunakan akun Google dengan email penerima undangan."
      : errorCode === "expired"
        ? "Tautan undangan tidak berlaku atau sudah kedaluwarsa. Minta pemilik buku kas mengirim ulang."
        : !token || error
          ? "Undangan tidak valid atau belum bisa dibuka. Periksa kembali tautan undangan."
          : null;
  return (
    <Box sx={styles.root}>
      <Logo size="sm" />
      <Typography variant="h1">Undangan buku kas keluarga</Typography>
      <Typography color="text.secondary">
        Masuk dengan akun Google yang menerima undangan untuk bergabung.
      </Typography>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <Button
        variant="contained"
        size="large"
        fullWidth
        disabled={!token}
        loading={pending}
        onClick={accept}
      >
        Terima dengan Google
      </Button>
      <Button href={PATH.login}>Kembali ke Login</Button>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 4,
    alignItems: "center",
    textAlign: "center",
    px: 4,
    py: 12,
  },
});
// #endregion
