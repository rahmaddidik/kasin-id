// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { AnalyticsView } from "@/components/organisms/analytics/AnalyticsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AnalyticsPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan laporan cashflow..."
        subtitle="Menghitung tren keuangan dan insight Kasin.ID"
      />
    }
  >
    <AnalyticsView />
  </Suspense>
);

export default AnalyticsPage;
// #endregion

// #region STYLES
// #endregion
