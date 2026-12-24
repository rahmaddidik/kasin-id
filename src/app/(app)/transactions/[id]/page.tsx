// #region IMPORT
import { Suspense } from "react";
import { TransactionDetailSkeleton } from "@/components/organisms/transactions/TransactionDetailSkeleton";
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
  <Suspense fallback={<TransactionDetailSkeleton includeChrome />}>
    <TransactionDetailLoader params={params} />
  </Suspense>
);

export default TransactionDetailPage;
// #endregion

// #region STYLES
// #endregion
