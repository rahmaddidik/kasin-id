// #region IMPORT
import { Suspense } from "react";
import {
  SplashScreenTarget,
  SplashScreenView,
} from "@/components/organisms/SplashScreenView";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { getAppEntry } from "@/lib/appEntry";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const SplashEntryResolver = async () => {
  const { path: targetPath } = await getAppEntry();
  return <SplashScreenTarget targetPath={targetPath} />;
};

const RootPage = () => (
  <MobileAppShell showAppControls={false}>
    <SplashScreenView>
      <Suspense fallback={null}>
        <SplashEntryResolver />
      </Suspense>
    </SplashScreenView>
  </MobileAppShell>
);

export default RootPage;
// #endregion

// #region STYLES
// #endregion
