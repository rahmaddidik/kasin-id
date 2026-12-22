// #region IMPORT
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { TransactionDetailView } from "@/components/organisms/transactions/TransactionDetailView";
// #endregion

// #region INTERFACE
export interface TransactionDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}
// #endregion

// #region MAIN RENDER
const TransactionDetailLoader = async ({
  params,
}: TransactionDetailPageProps) => {
  const { id } = await params;
  return <TransactionDetailView transactionId={id} />;
};

const TransactionDetailPage = ({ params }: TransactionDetailPageProps) => (
  <Suspense
    fallback={
      <LoadingSpinner
        label="Memuat detail transaksi..."
        subtitle="Sebentar ya, sedang mengambil rincian struk"
      />
    }
  >
    <TransactionDetailLoader params={params} />
  </Suspense>
);

export default TransactionDetailPage;
// #endregion

// #region STYLES
// #endregion
