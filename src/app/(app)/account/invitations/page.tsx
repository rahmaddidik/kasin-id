// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { HouseholdInvitations } from "@/components/organisms/account/HouseholdInvitations";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export default function InvitationsPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Memuat undangan..." />}>
      <HouseholdInvitations />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion
