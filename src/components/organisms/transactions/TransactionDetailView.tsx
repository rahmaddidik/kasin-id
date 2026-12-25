"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { LoadingContentGate } from "@/components/molecules/LoadingContentGate";
import { PageHeader } from "@/components/molecules/PageHeader";
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import { EditTransactionSheet } from "@/components/organisms/transactions/EditTransactionSheet";
import { TransactionDetailSkeleton } from "@/components/organisms/transactions/TransactionDetailSkeleton";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { PATH } from "@/constants/paths";
import { INPUT_SOURCE_LABEL } from "@/constants/transactions";
import { useDeleteTransaction } from "@/hooks/queries/useTransactionMutations";
import { useTransactionQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { isUnavailableQueryData } from "@/utils/queryError";
// #endregion

// #region INTERFACE
export interface TransactionDetailViewProps {
  transactionId: string;
}
// #endregion

// #region MAIN RENDER
export const TransactionDetailView = ({
  transactionId,
}: TransactionDetailViewProps) => {
  const router = useRouter();
  const { open, close, searchParams } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const { data: tx, isLoading, error } = useTransactionQuery(transactionId);
  const deleteMutation = useDeleteTransaction();

  const isDeleteOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.confirmDelete;

  const handleConfirmDelete = () => {
    deleteMutation.mutate(transactionId, {
      onSuccess: () => {
        showSnackbar("Transaksi berhasil dihapus");
        router.replace(PATH.transactions);
      },
      onError: (error) => {
        showSnackbar(
          error instanceof Error ? error.message : "Gagal menghapus transaksi",
          "error",
        );
      },
    });
  };

  const groupMeta = tx ? CATEGORY_GROUPS[tx.categoryGroup] : null;
  const signedAmount = tx
    ? tx.type === "income"
      ? tx.amount
      : tx.type === "expense"
        ? -tx.amount
        : tx.amount
    : 0;

  return (
    <Box sx={styles.root}>
      <PageHeader
        title="Detail Transaksi"
        showBack
        rightSlot={
          tx ? (
            <StatusPill label={INPUT_SOURCE_LABEL[tx.source]} tone="info" />
          ) : undefined
        }
      />

      <LoadingContentGate
        isLoading={isLoading && !tx}
        skeleton={<TransactionDetailSkeleton />}
        label="Memuat detail transaksi..."
        subtitle="Sebentar ya, sedang mengambil rincian struk"
      >
        {isUnavailableQueryData(error) || !tx || !groupMeta ? (
          <Alert severity="error">Transaksi tidak ditemukan.</Alert>
        ) : (
          <>
            <Card sx={styles.heroCard}>
              <StatusPill
                label={`${groupMeta.code} · ${groupMeta.label} (${tx.subCategory})`}
                tone="info"
              />
              <Typography variant="subtitle1">{tx.title}</Typography>
              <AmountDisplay
                amount={signedAmount}
                variant="heroMetric"
                signed={tx.type !== "transfer"}
                colorize={tx.type !== "transfer"}
              />
              <Typography variant="caption" color="text.secondary">
                {tx.displayDate} · {tx.displayTime} · {tx.accountName}
              </Typography>
            </Card>

            {tx.items && tx.items.length > 0 && (
              <Card sx={styles.sectionCard}>
                <Box sx={styles.sectionHeader}>
                  <Typography variant="overline" color="text.secondary">
                    RINCIAN ITEM STRUK ({tx.items.length})
                  </Typography>
                  {tx.ocrConfidence && (
                    <StatusPill
                      label={`AI OCR ${tx.ocrConfidence}%`}
                      tone="ai"
                    />
                  )}
                </Box>
                <Box sx={styles.listStack}>
                  {tx.items.map((item, index) => (
                    <Box
                      key={`${item.name}-${item.qtyLabel}-${index}`}
                      sx={styles.metaRow}
                    >
                      <Typography variant="body2">
                        {item.name} ({item.qtyLabel})
                      </Typography>
                      <Typography variant="body2Semibold">
                        {formatRupiah(item.amount)}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                <Divider />
                <Box sx={styles.metaRow}>
                  <Typography variant="body2Semibold">
                    Total Terbayar
                  </Typography>
                  <Typography
                    variant="body2Semibold"
                    color={
                      tx.type === "income"
                        ? "success"
                        : tx.type === "expense"
                          ? "error"
                          : "textPrimary"
                    }
                  >
                    {formatRupiah(tx.amount)}
                  </Typography>
                </Box>
              </Card>
            )}

            <Card sx={styles.sectionCard}>
              <Box sx={styles.metaRow}>
                <Typography variant="body2" color="text.secondary">
                  Dicatat oleh
                </Typography>
                <Typography
                  variant="body2Semibold"
                  align="right"
                  sx={styles.creatorName}
                >
                  {tx.createdByName || "Tidak diketahui"}
                </Typography>
              </Box>
              <Box sx={styles.metaRow}>
                <Typography variant="body2" color="text.secondary">
                  Sumber Rekening
                </Typography>
                <Typography variant="body2Semibold">
                  {tx.accountName}
                </Typography>
              </Box>
              {tx.targetAccountName && (
                <Box sx={styles.metaRow}>
                  <Typography variant="body2" color="text.secondary">
                    Rekening Tujuan
                  </Typography>
                  <Typography variant="body2Semibold">
                    {tx.targetAccountName}
                  </Typography>
                </Box>
              )}
              <Box sx={styles.metaRow}>
                <Typography variant="body2" color="text.secondary">
                  Sync Budget
                </Typography>
                <Typography variant="body2Semibold" color="info.main">
                  {groupMeta.label}
                </Typography>
              </Box>
              {tx.receiptFilename && (
                <Box sx={styles.metaRow}>
                  <Typography variant="body2" color="text.secondary">
                    Lampiran Foto Struk
                  </Typography>
                  <Typography variant="body2Semibold" color="primary.main">
                    {tx.receiptFilename}
                  </Typography>
                </Box>
              )}
              {tx.note && (
                <Box sx={styles.metaRow}>
                  <Typography variant="body2" color="text.secondary">
                    Catatan
                  </Typography>
                  <Typography variant="body2Semibold">{tx.note}</Typography>
                </Box>
              )}
            </Card>

            {(tx.source === "scan_ai" || tx.source === "voice_ai") && (
              <AiCalloutBanner badgeLabel="AI SYNC">
                <Typography variant="caption" color="brand.aiText">
                  Dicatat otomatis oleh Kasin.ID dan terhubung ke laporan
                  cashflow.
                </Typography>
              </AiCalloutBanner>
            )}

            {tx.isIncludedOpeningExpense && (
              <Alert severity="info">
                Pengeluaran ini sudah termasuk dalam saldo awal onboarding.
                Perubahan nominal atau penghapusan akan menyesuaikan basis
                pencatatan tanpa mengubah saldo rekening.
              </Alert>
            )}

            {tx.debtId ? (
              <Alert severity="info">
                Pembayaran ini terhubung dengan jadwal cicilan.
              </Alert>
            ) : tx.plannerId ? (
              <Alert severity="info">
                Transaksi ini terhubung dengan target planner dan tidak dapat
                diubah atau dihapus dari riwayat transaksi.
              </Alert>
            ) : (
              <>
                <Box sx={styles.actionFooter}>
                  <Button
                    variant="outlined"
                    color="error"
                    size="large"
                    onClick={() =>
                      open({ [OVERLAY_PARAM.modal]: MODAL_NAME.confirmDelete })
                    }
                    sx={styles.deleteBtn}
                  >
                    Hapus
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    size="large"
                    fullWidth
                    onClick={() =>
                      open({
                        [OVERLAY_PARAM.modal]: MODAL_NAME.editTransaction,
                      })
                    }
                  >
                    Edit Transaksi
                  </Button>
                </Box>

                <EditTransactionSheet transaction={tx} />

                <DialogConfirm
                  open={isDeleteOpen}
                  title="Hapus Transaksi?"
                  description={
                    tx.isIncludedOpeningExpense
                      ? "Pengeluaran ini akan dihapus dan basis saldo awal disesuaikan, sedangkan saldo rekening tetap terjaga."
                      : `Transaksi "${tx.title}" sebesar ${formatRupiah(tx.amount)} akan dihapus dan saldo ${tx.accountName} otomatis disesuaikan.`
                  }
                  confirmLabel="Ya, Hapus"
                  cancelLabel="Batal"
                  confirmColor="error"
                  submitting={deleteMutation.isPending}
                  onClose={close}
                  onConfirm={handleConfirmDelete}
                />
              </>
            )}
          </>
        )}
      </LoadingContentGate>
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
  heroCard: {
    p: 4,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1.5,
    textAlign: "center",
  },
  sectionCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  sectionHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  listStack: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  metaRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  creatorName: { minWidth: 0, overflowWrap: "anywhere" },
  aiBanner: {
    p: 3,
    bgcolor: "brand.aiBg",
    borderColor: "brand.aiBorder",
    display: "flex",
    alignItems: "center",
    gap: 2.5,
  },
  aiCopy: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    color: "brand.aiText",
  },
  actionFooter: {
    mt: "auto",
    position: "sticky",
    bottom: 0,
    mx: -4,
    px: 4,
    pt: 3,
    pb: 4,
    bgcolor: "background.paper",
    borderTop: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    gap: 2.5,
    zIndex: 15,
  },
  deleteBtn: {
    minWidth: 96,
    bgcolor: "error.light",
  },
});
// #endregion
