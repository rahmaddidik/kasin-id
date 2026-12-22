// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { DashboardView } from "@/components/organisms/dashboard/DashboardView";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <LoadingSpinner
          label="Menyiapkan ringkasan..."
          subtitle="Memuat cashflow, kategori, dan transaksi terbaru"
        />
      }
    >
      <DashboardView />
    </Suspense>
  );
}
// #endregion

// #region STYLES
// #endregion
