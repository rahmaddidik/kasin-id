"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { PageTransition } from "@/components/atoms/PageTransition";
import { MainPageHeader } from "@/components/molecules/MainPageHeader";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { AssetListPanel } from "@/components/organisms/assets/AssetListPanel";
import { DebtDashboardPanel } from "@/components/organisms/assets/DebtDashboardPanel";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
type AssetsTab = "bank" | "debt";

const ASSETS_TABS: readonly { value: AssetsTab; label: string }[] = [
  { value: "bank", label: "Bank & Aset" },
  { value: "debt", label: "Hutang & Cicilan" },
];
// #endregion

// #region MAIN RENDER
export const AssetsView = () => {
  const { searchParams, replace } = useOverlayRoute();
  const activeTab: AssetsTab =
    searchParams.get("tab") === "debt" ? "debt" : "bank";

  return (
    <Box sx={styles.root}>
      <MainPageHeader title="Aset & Cicilan" />
      <SegmentedTabGroup
        variant="segmented"
        options={ASSETS_TABS}
        value={activeTab}
        onChange={(tab) => replace({ tab })}
      />

      <PageTransition transitionKey={activeTab}>
        {activeTab === "bank" ? <AssetListPanel /> : <DebtDashboardPanel />}
      </PageTransition>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
});
// #endregion
