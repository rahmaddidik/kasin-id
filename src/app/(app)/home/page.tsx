// #region IMPORT
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/organisms/dashboard/DashboardSkeleton";
import { DashboardView } from "@/components/organisms/dashboard/DashboardView";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

export default function HomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton includeChrome />}>
      <DashboardView />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion
