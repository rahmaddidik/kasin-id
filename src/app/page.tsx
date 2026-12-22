// #region IMPORT

import { SplashScreenView } from "@/components/organisms/SplashScreenView";
import { MobileAppShell } from "@/components/templates/MobileAppShell";
import { getAppEntry } from "@/lib/appEntry";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const instant = false;

const RootPage = async () => {
  const { path: targetPath } = await getAppEntry();

  return (
    <MobileAppShell>
      <SplashScreenView targetPath={targetPath} />
    </MobileAppShell>
  );
};

export default RootPage;
// #endregion

// #region STYLES
// #endregion
