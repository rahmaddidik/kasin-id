// #region IMPORT
import { Suspense } from "react";
import { AiReviewSkeleton } from "@/components/organisms/ai/AiReviewSkeleton";
import { AiReviewView } from "@/components/organisms/ai/AiReviewView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AiReviewPage = () => (
  <Suspense fallback={<AiReviewSkeleton includeChrome />}>
    <AiReviewView />
  </Suspense>
);

export default AiReviewPage;
// #endregion

// #region STYLES
// #endregion
