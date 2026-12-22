"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Logo } from "@/components/atoms/Logo";
import { LoginBudgetIllustration } from "@/components/molecules/LoginBudgetIllustration";
import { PATH } from "@/constants/paths";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface AuthProps {
  googleEnabled: boolean;
  demoEnabled: boolean;
  authError?: string;
}
// #endregion

// #region MAIN RENDER
export const Auth = ({ googleEnabled, demoEnabled, authError }: AuthProps) => {
  const [pending, setPending] = useState<"google" | "demo" | null>(null);
  const [error, setError] = useState<string | undefined>(
    authError === "AccessDenied"
      ? "Akun Google ini belum diizinkan mengakses Kasin.ID. Pastikan email terverifikasi atau gunakan tautan undangan keluarga."
      : authError
        ? "Belum bisa masuk. Silakan coba lagi."
        : undefined,
  );

  const handleLogin = async (provider: "google" | "demo") => {
    setPending(provider);
    setError(undefined);

    try {
      if (provider === "google") {
        if (!googleEnabled) {
          setError("Login Google belum dikonfigurasi.");
          return;
        }
        await signIn("google", { callbackUrl: PATH.onboarding });
        return;
      }

      const result = await signIn("demo", {
        callbackUrl: PATH.home,
        redirect: false,
      });
      if (!result?.ok || result.error) throw new Error("Login demo failed");
      window.location.assign(PATH.home);
    } catch {
      setError("Belum bisa masuk. Silakan coba lagi.");
    } finally {
      setPending(null);
    }
  };

  return (
    <Box sx={styles.container}>
      <Box sx={styles.brand}>
        <Logo size="sm" />
      </Box>
      <LoginBudgetIllustration />
      <Box sx={styles.heading}>
        <Typography variant="display" component="h1" sx={styles.title}>
          Atur uang keluarga bersama
        </Typography>
        <Typography
          variant="body2"
          color="textSecondary"
          sx={styles.description}
        >
          Catat pengeluaran, atur budget, dan pantau aset keluarga dalam satu
          tempat.
        </Typography>
      </Box>
      <Box sx={styles.actions}>
        <Button
          variant="googleSignIn"
          fullWidth
          size="large"
          disabled={pending !== null}
          loading={pending === "google"}
          onClick={() => handleLogin("google")}
          startIcon={
            <Image
              src="/google-g.png"
              width={18}
              height={18}
              alt=""
              unoptimized
            />
          }
        >
          Masuk dengan Google
        </Button>
        {demoEnabled && (
          <Button
            variant="text"
            disabled={pending !== null}
            loading={pending === "demo"}
            onClick={() => handleLogin("demo")}
          >
            Buka demo lokal
          </Button>
        )}
        {error && (
          <Alert severity="error" icon={false}>
            <AlertTitle>Masuk belum selesai</AlertTitle>
            {error}
          </Alert>
        )}
      </Box>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    display: "flex",
    flexDirection: "column",
    px: 2,
    pt: (theme) =>
      `max(${theme.spacing(12)}, calc(env(safe-area-inset-top) + ${theme.spacing(3)}))`,
    pb: 6,
  },
  brand: { minHeight: (theme) => theme.spacing(9.5), mb: 5 },
  heading: { display: "grid", gap: 1.5, mt: 7.5 },
  title: (theme) => ({
    [theme.breakpoints.down(360)]: theme.typography.h1,
  }),
  description: { maxWidth: (theme) => theme.spacing(68) },
  actions: { display: "grid", gap: 5.5, mt: 8 },
});
// #endregion
