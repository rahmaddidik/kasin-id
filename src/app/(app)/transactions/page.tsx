// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { TransactionsView } from "@/components/organisms/transactions/TransactionsView";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const TransactionsPage = () => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Menyiapkan riwayat transaksi..."
        subtitle="Mengambil catatan pemasukan & pengeluaran keluarga"
      />
    }
  >
    <TransactionsView />
  </Suspense>
);

export default TransactionsPage;
// #endregion

// #region STYLES
// #endregion
