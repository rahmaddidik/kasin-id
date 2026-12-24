// #region IMPORT
import { Suspense } from "react";
import { BudgetMonthlySkeleton } from "@/components/organisms/budget/BudgetMonthlySkeleton";
import { BudgetView } from "@/components/organisms/budget/BudgetView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const BudgetPage = () => (
  <Suspense fallback={<BudgetMonthlySkeleton includeChrome />}>
    <BudgetView />
  </Suspense>
);

export default BudgetPage;
// #endregion

// #region STYLES
// #endregion
