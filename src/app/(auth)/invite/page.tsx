// #region IMPORT
import { InvitationAcceptance } from "@/components/organisms/account/InvitationAcceptance";
import { MobileAppShell } from "@/components/templates/MobileAppShell";

// #endregion

// #region INTERFACE
interface InvitePageProps {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
}
// #endregion

// #region MAIN RENDER
export const instant = false;

export default async function InvitePage({ searchParams }: InvitePageProps) {
  const { token, error } = await searchParams;
  return (
    <MobileAppShell showAppControls={false}>
      <InvitationAcceptance
        token={typeof token === "string" ? token : ""}
        errorCode={typeof error === "string" ? error : undefined}
      />
    </MobileAppShell>
  );
}
// #endregion

// #region STYLES
// #endregion
