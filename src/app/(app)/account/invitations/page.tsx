// #region IMPORT
import { Suspense } from "react";
import { HouseholdInvitations } from "@/components/organisms/account/HouseholdInvitations";
import { HouseholdInvitationsSkeleton } from "@/components/organisms/account/HouseholdInvitationsSkeleton";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default function InvitationsPage() {
  return (
    <Suspense fallback={<HouseholdInvitationsSkeleton includeChrome />}>
      <HouseholdInvitations />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion
