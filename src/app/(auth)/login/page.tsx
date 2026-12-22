// #region IMPORT
import { redirect } from "next/navigation";
import { Auth } from "@/components/organisms/Auth";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { demoAuthEnabled, googleAuthConfig } from "@/constants/auth";
import { getAppEntry } from "@/lib/appEntry";

// #endregion

// #region INTERFACE
interface LoginPageProps {
  searchParams: Promise<{
    error?: string | string[];
  }>;
}
// #endregion

// #region MAIN RENDER
export const instant = false;

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  const { error } = await searchParams;
  const entry = await getAppEntry();
  if (entry.kind !== "login") redirect(entry.path);

  return (
    <MobileAppShell>
      <Auth
        googleEnabled={Boolean(googleAuthConfig)}
        demoEnabled={demoAuthEnabled}
        authError={typeof error === "string" ? error : undefined}
      />
    </MobileAppShell>
  );
};

export default LoginPage;
// #endregion

// #region STYLES
// #endregion
