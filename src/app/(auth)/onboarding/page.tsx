// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { redirect } from "next/navigation";
import { Logo } from "@/components/atoms/Logo";
import { AccountSignOut } from "@/components/molecules/AccountSignOut";
import { HouseholdSwitcher } from "@/components/organisms/account/HouseholdSwitcher";
import { OnboardingWizard } from "@/components/organisms/onboarding/OnboardingWizard";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { PATH } from "@/constants/paths";
import { getAppEntry } from "@/lib/appEntry";
import { getSessionServer } from "@/lib/auth";
import { getDatabase } from "@/lib/db";
import { listHouseholdMemberships } from "@/lib/googleAccount";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

export default async function OnboardingPage() {
  const entry = await getAppEntry();
  if (entry.path !== PATH.onboarding) redirect(entry.path);

  const session = await getSessionServer();
  const memberships =
    session?.authProvider === "google" && session.user?.id
      ? await listHouseholdMemberships(getDatabase(), session.user.id).catch(
          () => [],
        )
      : [];

  return (
    <MobileAppShell showAppControls={false}>
      {memberships.length > 1 && (
        <Box sx={styles.switcher}>
          <HouseholdSwitcher
            memberships={memberships}
            activeHouseholdId={session?.activeHouseholdId}
          />
        </Box>
      )}
      {entry.kind === "wizard" ? (
        <OnboardingWizard
          key={entry.householdId}
          householdId={entry.householdId}
          initialProgress={entry.progress}
        />
      ) : (
        <Box sx={styles.status}>
          <Logo size="sm" />
          <Typography variant="h1">
            {entry.kind === "waiting"
              ? "Buku kas belum siap"
              : "Pengaturan belum bisa dibuka"}
          </Typography>
          <Alert severity="info">
            {entry.kind === "waiting"
              ? "Pemilik buku kas perlu menyelesaikan pengaturan awal."
              : entry.kind === "retry"
                ? "Draf belum bisa dimuat. Silakan coba lagi."
                : "Buku kas untuk akun ini belum tersedia."}
          </Alert>
          <Button href={PATH.onboarding} variant="outlined">
            Coba lagi
          </Button>
          <AccountSignOut />
        </Box>
      )}
    </MobileAppShell>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  switcher: { p: 2 },
  status: { display: "grid", gap: 4, p: 2, py: 6 },
});
// #endregion
