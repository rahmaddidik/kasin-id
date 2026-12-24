// #region IMPORT
import { Suspense } from "react";
import { AssetListSkeleton } from "@/components/organisms/assets/AssetListSkeleton";
import { AssetsView } from "@/components/organisms/assets/AssetsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const AssetsPage = () => (
  <Suspense fallback={<AssetListSkeleton includeChrome />}>
    <AssetsView />
  </Suspense>
);

export default AssetsPage;
// #endregion

// #region STYLES
// #endregion
