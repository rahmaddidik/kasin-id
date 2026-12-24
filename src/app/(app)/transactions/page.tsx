// #region IMPORT
import { Suspense } from "react";
import { TransactionsSkeleton } from "@/components/organisms/transactions/TransactionsSkeleton";
import { TransactionsView } from "@/components/organisms/transactions/TransactionsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const TransactionsPage = () => (
  <Suspense fallback={<TransactionsSkeleton includeChrome />}>
    <TransactionsView />
  </Suspense>
);

export default TransactionsPage;
// #endregion

// #region STYLES
// #endregion
