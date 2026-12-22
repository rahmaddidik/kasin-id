// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { AiReviewView } from "@/components/organisms/ai/AiReviewView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AiReviewPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan ulasan AI..."
        subtitle="Menyusun draf transaksi hasil baca Kasin.ID"
      />
    }
  >
    <AiReviewView />
  </Suspense>
);

export default AiReviewPage;
// #endregion

// #region STYLES
// #endregion
