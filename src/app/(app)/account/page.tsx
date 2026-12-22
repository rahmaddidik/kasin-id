// #region IMPORT
import { AccountView } from "@/components/organisms/account/AccountView";
import { getAppEntry } from "@/lib/appEntry";
import { getDatabase } from "@/lib/db";
import { listHouseholdMemberships } from "@/lib/googleAccount";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

export default async function AccountPage() {
  const entry = await getAppEntry();
  const memberships =
    entry.kind === "home"
      ? await listHouseholdMemberships(getDatabase(), entry.userId)
      : [];
  return <AccountView memberships={memberships} />;
}
// #endregion

// #region STYLES
// #endregion
