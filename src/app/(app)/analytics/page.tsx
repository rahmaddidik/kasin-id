// #region IMPORT
import { Suspense } from "react";
import { AnalyticsSkeleton } from "@/components/organisms/analytics/AnalyticsSkeleton";
import { AnalyticsView } from "@/components/organisms/analytics/AnalyticsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AnalyticsPage = () => (
  <Suspense fallback={<AnalyticsSkeleton includeChrome />}>
    <AnalyticsView />
  </Suspense>
);

export default AnalyticsPage;
// #endregion

// #region STYLES
// #endregion
