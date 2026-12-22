"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { EmptyState } from "@/components/molecules/EmptyState";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { ManualExpensePanel } from "@/components/organisms/quick-input/ManualExpensePanel";
import { ManualIncomePanel } from "@/components/organisms/quick-input/ManualIncomePanel";
import { ManualTransferSubPanel } from "@/components/organisms/quick-input/ManualTransferSubPanel";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { PATH } from "@/constants/paths";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";

// #endregion

// #region INTERFACE
type ManualEntryType = "expense" | "income" | "transfer";
// #endregion

// #region MAIN RENDER
export const QuickInputManualTab = () => {
  const router = useRouter();
  const { searchParams } = useOverlayRoute();
  const { data, isLoading, isError, error } = useAccountsQuery();
  const accounts = data ?? [];

  const rawType = searchParams.get(OVERLAY_PARAM.type);
  const prefillType: ManualEntryType | null =
    rawType === "expense" || rawType === "income" || rawType === "transfer"
      ? rawType
      : null;
  const rawAmount = Number(searchParams.get(OVERLAY_PARAM.amount));
  const prefillAmount =
    Number.isFinite(rawAmount) && rawAmount > 0
      ? Math.round(rawAmount)
      : undefined;
  const prefillAccountId =
    searchParams.get(OVERLAY_PARAM.accountId) ?? undefined;

  const [entryType, setEntryType] = useState<ManualEntryType>(
    prefillType ?? "expense",
  );

  useEffect(() => {
    if (prefillType) {
      setEntryType(prefillType);
    }
  }, [prefillType]);

  if (isLoading) {
    return (
      <LoadingSpinner
        label="Memuat rekening..."
        subtitle="Mengambil daftar aset aktif untuk transaksi"
      />
    );
  }

  if (isUnavailableQueryData(error) || (isError && data === undefined)) {
    return (
      <Alert severity="error">
        Gagal memuat daftar rekening. Silakan tutup dan coba lagi.
      </Alert>
    );
  }

  if (accounts.length === 0) {
    return (
      <EmptyState
        icon={<Wallet size={20} />}
        title="Belum ada rekening aktif"
        description="Tambahkan minimal satu rekening aset terlebih dahulu sebelum mencatat transaksi."
        actionLabel="Buka Halaman Aset"
        onAction={() =>
          router.push(
            `${PATH.assets}?${OVERLAY_PARAM.modal}=${MODAL_NAME.accountForm}`,
          )
        }
      />
    );
  }

  return (
    <Box sx={styles.root}>
      <SegmentedTabGroup
        variant="transactionType"
        value={entryType}
        onChange={setEntryType}
        ariaLabel="Tipe transaksi"
        options={[
          { value: "expense", label: "Pengeluaran", tone: "expense" },
          { value: "income", label: "Pemasukan", tone: "income" },
          { value: "transfer", label: "Transfer", tone: "transfer" },
        ]}
      />

      {entryType === "expense" && (
        <ManualExpensePanel
          accounts={accounts}
          initialAmount={prefillAmount}
          initialAccountId={prefillAccountId}
        />
      )}
      {entryType === "income" && (
        <ManualIncomePanel
          accounts={accounts}
          initialAmount={prefillAmount}
          initialAccountId={prefillAccountId}
        />
      )}
      {entryType === "transfer" && (
        <ManualTransferSubPanel
          accounts={accounts}
          initialAmount={prefillAmount}
          initialFromAccountId={
            prefillType === "income" ? undefined : prefillAccountId
          }
          initialToAccountId={
            prefillType === "income" ? prefillAccountId : undefined
          }
        />
      )}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
});
// #endregion
