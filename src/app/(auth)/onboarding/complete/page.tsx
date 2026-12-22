// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { redirect } from "next/navigation";
import { OnboardingSuccessIllustration } from "@/components/molecules/OnboardingSuccessIllustration";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { PATH } from "@/constants/paths";
import { getAppEntry } from "@/lib/appEntry";
import { getDatabase } from "@/lib/db";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

export default async function OnboardingCompletePage() {
  const entry = await getAppEntry();
  if (entry.kind !== "home") redirect(entry.path);

  const invitation =
    entry.role === "owner"
      ? await getDatabase()
          .query<{ delivery_status: "pending" | "sent" | "failed" }>(
            `SELECT delivery_status FROM household_invitations
         WHERE household_id = $1 AND revoked_at IS NULL
         ORDER BY created_at DESC LIMIT 1`,
            [entry.householdId],
          )
          .then(({ rows }) => rows[0])
          .catch(() => undefined)
      : undefined;

  return (
    <MobileAppShell showAppControls={false}>
      <Box sx={styles.container}>
        <Box sx={styles.content}>
          <OnboardingSuccessIllustration />
          <Typography variant="h1">Buku kasmu siap</Typography>
          <Typography color="textSecondary">
            Aset utamamu sudah tersedia.
            <br />
            Buka Home untuk mulai mencatat.
          </Typography>
          {invitation?.delivery_status === "pending" && (
            <Alert severity="info">Undangan sedang disiapkan.</Alert>
          )}
          {invitation?.delivery_status === "sent" && (
            <Alert severity="success">Undangan sudah dikirim.</Alert>
          )}
          {invitation?.delivery_status === "failed" && (
            <Alert severity="warning">Undangan belum berhasil dikirim.</Alert>
          )}
        </Box>
        <Button href={PATH.home} variant="contained" size="large" fullWidth>
          Ke Home
        </Button>
      </Box>
    </MobileAppShell>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  container: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    px: 2,
    pt: "clamp(64px, 16.2svh, 137px)",
    pb: "max(clamp(24px, 10svh, 88px), env(safe-area-inset-bottom))",
  },
  content: {
    display: "grid",
    flex: 1,
    alignContent: "start",
    justifyItems: "center",
    textAlign: "center",
    gap: 4,
    pb: 8,
  },
});
// #endregion
