"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { PageTransition } from "@/components/atoms/PageTransition";
import { MainPageHeader } from "@/components/molecules/MainPageHeader";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { BudgetMonthlyPanel } from "@/components/organisms/budget/BudgetMonthlyPanel";
import { BudgetPlannerPanel } from "@/components/organisms/budget/BudgetPlannerPanel";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
type BudgetTab = "monthly" | "planner";

const BUDGET_TABS: readonly { value: BudgetTab; label: string }[] = [
  { value: "monthly", label: "Bulanan" },
  { value: "planner", label: "Planner" },
];
// #endregion

// #region MAIN RENDER
export const BudgetView = () => {
  const { searchParams, replace } = useOverlayRoute();
  const activeTab: BudgetTab =
    searchParams.get("tab") === "planner" ? "planner" : "monthly";

  return (
    <Box sx={styles.root}>
      <MainPageHeader title="Budget" />
      <SegmentedTabGroup
        variant="segmented"
        options={BUDGET_TABS}
        value={activeTab}
        onChange={(tab) => replace({ tab })}
      />

      <PageTransition transitionKey={activeTab}>
        {activeTab === "monthly" ? (
          <BudgetMonthlyPanel />
        ) : (
          <BudgetPlannerPanel />
        )}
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
