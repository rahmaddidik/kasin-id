// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { BudgetView } from "@/components/organisms/budget/BudgetView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const BudgetPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan budget keluarga..."
        subtitle="Menyinkronkan alokasi bulanan & target planner"
      />
    }
  >
    <BudgetView />
  </Suspense>
);

export default BudgetPage;
// #endregion

// #region STYLES
// #endregion
