"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AmountDisplay } from "@/components/atoms/AmountDisplay";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { FilterChipRow } from "@/components/molecules/FilterChipRow";
import { FormInlineSelectRow } from "@/components/molecules/FormInlineRow";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { usePayDebtMutation } from "@/hooks/queries/useDebts";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import { type PayDebtFormData, payDebtSchema } from "@/schemas/asset.schema";
import type { DebtItem } from "@/types/domain";
import {
  formatDisplayDate,
  getDebtPaymentCycleOptions,
  getReferenceNow,
} from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PayDebtSheetProps {
  debts: DebtItem[];
}
// #endregion

// #region MAIN RENDER
export const PayDebtSheet = ({ debts }: PayDebtSheetProps) => {
  const { mode } = useAppWorkspace();
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();

  const isOpen = searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.payDebt;
  const debtId = searchParams.get(OVERLAY_PARAM.id);
  const debt = debts.find((item) => item.id === debtId);

  const { data: accounts = [] } = useAccountsQuery();
  const payDebtMutation = usePayDebtMutation();
  const bestAccountId =
    accounts.find((account) => account.id === debt?.defaultAccountId)?.id ??
    accounts[0]?.id ??
    "";
  const defaultCycle =
    debt?.paymentCycles?.find((cycle) => !cycle.paid)?.value ?? "next_cycle";
  const now = canUseMock(mode) ? getReferenceNow() : new Date();

  const form = useForm<PayDebtFormData>({
    resolver: zodResolver(payDebtSchema),
    defaultValues: {
      accountId: bestAccountId,
      cycleMode: defaultCycle,
    },
  });

  useEffect(() => {
    if (debt && isOpen) {
      form.reset({
        accountId: bestAccountId,
        cycleMode: defaultCycle,
      });
    }
  }, [debt, isOpen, bestAccountId, defaultCycle, form]);

  const selectedAccountId = form.watch("accountId");
  const selectedAccount = accounts.find((acc) => acc.id === selectedAccountId);

  const selectedCycle = debt?.paymentCycles?.find(
    (cycle) => cycle.value === form.watch("cycleMode"),
  );

  if (!debt) {
    return (
      <BottomSheet open={isOpen} title="Bayar Tagihan Cicilan" onClose={close}>
        <Alert severity="error">Cicilan tidak ditemukan.</Alert>
      </BottomSheet>
    );
  }

  const amount = Math.min(debt.remainingPrincipal, debt.monthlyInstallment);
  const isPaidOff =
    debt.paidTenor >= debt.totalTenor || debt.remainingPrincipal <= 0;
  const insufficient = Boolean(
    selectedAccount && selectedAccount.balance < amount,
  );
  const cycleOptions = debt.paymentCycles
    ? debt.paymentCycles
        .filter((cycle) => !cycle.paid)
        .map(({ value, label }) => ({ value, label }))
    : getDebtPaymentCycleOptions(now);
  const nextTenor = Math.min(debt.paidTenor + 1, debt.totalTenor);
  const nextRemaining = Math.max(debt.remainingPrincipal - amount, 0);
  const nextProgressPct =
    debt.totalTenor > 0 ? Math.round((nextTenor / debt.totalTenor) * 100) : 0;

  const handleSubmit = (values: PayDebtFormData) => {
    payDebtMutation.mutate(
      {
        debtId: debt.id,
        payload: { ...values, periodStart: selectedCycle?.periodStart },
      },
      {
        onSuccess: () => {
          showSnackbar(`Pembayaran ${debt.name} berhasil dicatat`);
          close();
        },
        onError: (err) => {
          showSnackbar(
            err instanceof Error ? err.message : "Pembayaran gagal",
            "error",
          );
        },
      },
    );
  };

  return (
    <BottomSheet
      open={isOpen}
      title="Bayar Tagihan Cicilan"
      subtitle="Catat pembayaran & update progres tenor otomatis"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="pay-debt-form"
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          loading={payDebtMutation.isPending}
          disabled={
            !selectedAccount ||
            insufficient ||
            isPaidOff ||
            !cycleOptions.length ||
            Boolean(selectedCycle?.paid)
          }
        >
          Tandai Lunas & Catat Pembayaran
        </Button>
      }
    >
      <FormProvider {...form}>
        <Box
          id="pay-debt-form"
          component="form"
          onSubmit={form.handleSubmit(handleSubmit)}
          sx={styles.form}
        >
          <Card sx={styles.heroCard}>
            <Box sx={styles.heroTop}>
              <Typography variant="subtitle2">{debt.name}</Typography>
              <StatusPill
                label={`Tenor ${debt.paidTenor} → ${nextTenor}/${debt.totalTenor}`}
                tone="error"
              />
            </Box>
            <Box sx={styles.heroMid}>
              <AmountDisplay amount={amount} variant="heroMetric" />
              <Typography variant="caption" color="error.main">
                Jatuh tempo {selectedCycle?.dueLabel ?? debt.dueLabel}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              Sisa angsuran setelah bayar: {formatRupiah(nextRemaining)} (
              {nextProgressPct}% lunas)
            </Typography>
          </Card>

          <Box sx={styles.sectionBlock}>
            <Typography variant="overline" color="text.secondary">
              BAYAR DARI REKENING
            </Typography>
            <FilterChipRow
              wrap
              options={accounts.map((acc) => ({
                value: acc.id,
                label: `${acc.name} · ${formatRupiah(acc.balance, {
                  compact: true,
                  withoutPrefix: true,
                })}`,
              }))}
              value={selectedAccountId}
              onChange={(accountId) => form.setValue("accountId", accountId)}
            />
          </Box>

          <Card sx={styles.metaCard}>
            <Box sx={styles.metaRow}>
              <Typography variant="caption" color="text.secondary">
                Tanggal Pembayaran
              </Typography>
              <Typography variant="body2Semibold">
                Hari ini · {formatDisplayDate(now)}
              </Typography>
            </Box>
            <Divider />
            {cycleOptions.length > 0 && (
              <FormInlineSelectRow<PayDebtFormData>
                name="cycleMode"
                label="Periode Budget"
                options={cycleOptions}
                valueColor="primary.main"
              />
            )}
          </Card>

          {insufficient && (
            <Alert severity="error">Saldo rekening tidak mencukupi.</Alert>
          )}
          {isPaidOff && <Alert severity="info">Cicilan sudah lunas.</Alert>}
          {!cycleOptions.length && !isPaidOff && (
            <Alert severity="info">
              {debt.paymentCycles?.length === 0
                ? "Cicilan ini belum memasuki periode pembayaran."
                : "Kedua periode pembayaran sudah tercatat."}
            </Alert>
          )}
          <AiCalloutBanner badgeLabel="AUTO">
            <Typography variant="caption" color="brand.aiText">
              Otomatis memotong saldo {selectedAccount?.name ?? "rekening"}{" "}
              &amp; mencatat transaksi di Riwayat.
            </Typography>
          </AiCalloutBanner>
        </Box>
      </FormProvider>
    </BottomSheet>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  heroCard: {
    p: 3.5,
    bgcolor: "error.light",
    borderColor: "category.cicilan.border",
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  heroTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  heroMid: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 2,
  },
  sectionBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  metaCard: {
    py: 2.5,
    px: 3.5,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  metaRow: {
    minHeight: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  autoBanner: {
    p: 3,
    bgcolor: "brand.aiBg",
    borderColor: "brand.aiBorder",
    display: "flex",
    alignItems: "center",
    gap: 2,
  },
});
// #endregion
