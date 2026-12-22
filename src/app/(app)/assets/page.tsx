// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { AssetsView } from "@/components/organisms/assets/AssetsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AssetsPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan aset & cicilan..."
        subtitle="Memuat saldo rekening, investasi, dan jadwal cicilan"
      />
    }
  >
    <AssetsView />
  </Suspense>
);

export default AssetsPage;
// #endregion

// #region STYLES
// #endregion
