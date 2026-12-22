"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { FormSwitchCard } from "@/components/molecules/FormSwitchCard";
import { FormTextField } from "@/components/molecules/FormTextField";
import { DebtLoanAmountCard } from "@/components/organisms/assets/DebtLoanAmountCard";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import {
  DEBT_CATEGORY_LABELS,
  DEBT_CATEGORY_OPTIONS,
} from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  useCreateDebtMutation,
  useDeleteDebtMutation,
  useUpdateDebtMutation,
} from "@/hooks/queries/useDebts";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type DebtFormData,
  debtFormSchema,
  debtUpdateSchema,
} from "@/schemas/asset.schema";
import type { DebtItem } from "@/types/domain";
import {
  formatMonthKey,
  getDebtStartMonthOptions,
  getDefaultFirstDueMonth,
  getReferenceNow,
} from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface DebtFormSheetProps {
  debts: DebtItem[];
  currentMonthlyDebt: number;
  monthlyIncome: number;
}
// #endregion

// #region MAIN RENDER
export const DebtFormSheet = ({
  debts,
  currentMonthlyDebt,
  monthlyIncome,
}: DebtFormSheetProps) => {
  const { mode } = useAppWorkspace();
  const isMock = canUseMock(mode);
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const isOpen = searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.debtForm;
  const { data: accounts } = useAccountsQuery();
  const createDebtMutation = useCreateDebtMutation();
  const updateDebtMutation = useUpdateDebtMutation();
  const deleteDebtMutation = useDeleteDebtMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const editId = searchParams.get(OVERLAY_PARAM.id);
  const editingDebt = editId
    ? debts.find((debt) => debt.id === editId)
    : undefined;
  const missingDebt = Boolean(editId && !editingDebt);

  const defaultAccountId =
    accounts?.find((acc) => acc.kind === "bank")?.id ?? accounts?.[0]?.id ?? "";
  const referenceNow = useMemo(
    () => (isMock ? getReferenceNow() : new Date()),
    [isMock],
  );
  const currentMonthKey = formatMonthKey(referenceNow);

  const form = useForm<DebtFormData>({
    resolver: zodResolver(editId ? debtUpdateSchema : debtFormSchema),
    defaultValues: {
      category: "bank",
      name: "",
      monthlyInstallment: isMock ? 850_000 : 0,
      totalTenor: 24,
      paidTenor: 0,
      dueDay: 10,
      firstDueMonth: getDefaultFirstDueMonth(10, referenceNow),
      defaultAccountId,
      autoSyncBudget: true,
      currentPeriodPaid: false,
    },
  });

  useEffect(() => {
    if (!isOpen) {
      setConfirmOpen(false);
      return;
    }
    if (editingDebt) {
      form.reset({
        category: editingDebt.category,
        name: editingDebt.name,
        monthlyInstallment: editingDebt.monthlyInstallment,
        totalTenor: editingDebt.totalTenor,
        paidTenor: editingDebt.paidTenor,
        dueDay: editingDebt.dueDay,
        firstDueMonth:
          editingDebt.firstDueMonth ??
          (editingDebt.hasPayments
            ? undefined
            : (editingDebt.paymentCycles?.[0]?.dueDate?.slice(0, 7) ??
              currentMonthKey)),
        defaultAccountId: accounts?.some(
          (account) => account.id === editingDebt.defaultAccountId,
        )
          ? editingDebt.defaultAccountId
          : defaultAccountId,
        autoSyncBudget: editingDebt.autoSyncBudget,
        currentPeriodPaid: Boolean(editingDebt.currentPeriodPaid),
      });
    } else {
      form.reset({
        category: "bank",
        name: "",
        monthlyInstallment: isMock ? 850_000 : 0,
        totalTenor: 24,
        paidTenor: 0,
        dueDay: 10,
        firstDueMonth: getDefaultFirstDueMonth(10, referenceNow),
        defaultAccountId,
        autoSyncBudget: true,
        currentPeriodPaid: false,
      });
    }
  }, [
    isOpen,
    defaultAccountId,
    form,
    isMock,
    editingDebt,
    accounts,
    referenceNow,
    currentMonthKey,
  ]);

  const watchedCategory = form.watch("category");
  const watchedMonthly = form.watch("monthlyInstallment") || 0;
  const watchedTenor = form.watch("totalTenor") || 0;
  const watchedDueDay = form.watch("dueDay");
  const watchedFirstDueMonth = form.watch("firstDueMonth");

  useEffect(() => {
    if (
      !editingDebt &&
      isOpen &&
      !form.formState.dirtyFields.firstDueMonth &&
      watchedDueDay >= 1 &&
      watchedDueDay <= 31
    ) {
      form.setValue(
        "firstDueMonth",
        getDefaultFirstDueMonth(watchedDueDay, referenceNow),
        { shouldDirty: false },
      );
    }
  }, [editingDebt, isOpen, watchedDueDay, referenceNow, form]);

  const firstDueMonthOptions = getDebtStartMonthOptions(
    watchedFirstDueMonth,
    referenceNow,
  );

  const totalLoan =
    watchedMonthly * Math.max(watchedTenor - (form.watch("paidTenor") ?? 0), 0);
  const previousMonthly =
    editingDebt && editingDebt.remainingPrincipal > 0
      ? editingDebt.monthlyInstallment
      : 0;
  const nextMonthlyDebt =
    currentMonthlyDebt - previousMonthly + (totalLoan > 0 ? watchedMonthly : 0);
  const nextDtiPercent =
    monthlyIncome > 0
      ? Number(((nextMonthlyDebt / monthlyIncome) * 100).toFixed(1))
      : 0;

  const accountOptions = (accounts ?? []).map((acc) => ({
    label: acc.name,
    value: acc.id,
  }));

  const handleSubmit = async (values: DebtFormData) => {
    if (missingDebt) return;
    try {
      if (editingDebt) {
        await updateDebtMutation.mutateAsync({
          id: editingDebt.id,
          payload: values,
        });
        showSnackbar("Jadwal cicilan berhasil diperbarui");
      } else {
        await createDebtMutation.mutateAsync(values);
        showSnackbar("Jadwal cicilan baru berhasil disimpan");
      }
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan jadwal cicilan",
        "error",
      );
    }
  };

  const handleDelete = async () => {
    if (!editingDebt) return;
    try {
      await deleteDebtMutation.mutateAsync(editingDebt.id);
      setConfirmOpen(false);
      showSnackbar("Jadwal cicilan dihapus");
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal menghapus cicilan",
        "error",
      );
    }
  };

  const isSaving = createDebtMutation.isPending || updateDebtMutation.isPending;

  return (
    <>
      <BottomSheet
        open={isOpen}
        title={editingDebt ? "Edit Cicilan" : "Tambah Cicilan Baru"}
        subtitle="Jadwalkan angsuran rutin agar budget selalu aman"
        onClose={close}
        footer={
          <Box sx={styles.footerActions}>
            {editingDebt && (
              <Button
                type="button"
                variant="outlined"
                color="error"
                onClick={() => setConfirmOpen(true)}
                disabled={isSaving || deleteDebtMutation.isPending}
              >
                Hapus
              </Button>
            )}
            <Button
              type="submit"
              form="debt-form"
              variant="contained"
              color="primary"
              size="large"
              fullWidth
              loading={isSaving}
              disabled={
                !defaultAccountId || missingDebt || deleteDebtMutation.isPending
              }
            >
              {editingDebt ? "Simpan Perubahan" : "Simpan Jadwal Cicilan"}
            </Button>
          </Box>
        }
      >
        {missingDebt ? (
          <Alert severity="error">Cicilan tidak ditemukan.</Alert>
        ) : (
          <FormProvider {...form}>
            <Box
              id="debt-form"
              component="form"
              onSubmit={form.handleSubmit(handleSubmit)}
              sx={styles.form}
            >
              <Card sx={styles.sectionCard}>
                <Typography variant="overline" color="text.secondary">
                  KATEGORI & NAMA PINJAMAN
                </Typography>
                <Box sx={styles.categoryRow}>
                  {DEBT_CATEGORY_OPTIONS.map((option) => (
                    <ChoiceChip
                      key={option.key}
                      label={option.label}
                      tone="pink"
                      selected={
                        DEBT_CATEGORY_LABELS[watchedCategory] === option.label
                      }
                      onClick={() =>
                        form.setValue("category", option.key, {
                          shouldValidate: true,
                        })
                      }
                    />
                  ))}
                </Box>
                <FormTextField<DebtFormData>
                  name="name"
                  label="Nama Pinjaman"
                  placeholder="Cicilan Motor Listrik · BCA Finance"
                  size="small"
                  required
                />
              </Card>

              <DebtLoanAmountCard totalLoan={totalLoan} />

              <FormTextField<DebtFormData>
                name="dueDay"
                label="Tanggal jatuh tempo (1–31)"
                type="number"
                size="small"
                required
              />

              {editingDebt?.hasPayments ? (
                editingDebt.firstDueMonth ? (
                  <Box>
                    <Typography variant="labelMedium" color="text.secondary">
                      Bulan mulai tagihan
                    </Typography>
                    <Typography variant="body1Semibold">
                      {firstDueMonthOptions.find(
                        (option) => option.value === editingDebt.firstDueMonth,
                      )?.label ?? editingDebt.firstDueMonth}
                    </Typography>
                  </Box>
                ) : null
              ) : (
                <FormSelectField<DebtFormData>
                  name="firstDueMonth"
                  label="Bulan mulai tagihan"
                  options={firstDueMonthOptions}
                  size="small"
                  required
                />
              )}

              {editingDebt?.hasPayments ? (
                <Box>
                  <Typography variant="labelMedium" color="text.secondary">
                    Tenor sudah terbayar (bulan)
                  </Typography>
                  <Typography variant="body1Semibold">
                    {editingDebt.paidTenor}
                  </Typography>
                </Box>
              ) : (
                <FormTextField<DebtFormData>
                  name="paidTenor"
                  label="Tenor sudah terbayar (bulan)"
                  type="number"
                  size="small"
                />
              )}

              <FormSelectField<DebtFormData>
                name="defaultAccountId"
                label="Rekening Pembayaran Utama"
                options={accountOptions}
                size="small"
                required
              />

              {(!watchedFirstDueMonth ||
                watchedFirstDueMonth <= currentMonthKey) && (
                <FormSwitchCard<DebtFormData>
                  name="currentPeriodPaid"
                  title="Tagihan periode ini sudah dibayar"
                  description={
                    editingDebt?.currentPeriodPaidByPayment
                      ? "Periode ini sudah tercatat dibayar lewat pembayaran cicilan."
                      : "Lewati pengingat periode berjalan tanpa memotong saldo atau mencatat transaksi baru."
                  }
                  disabled={Boolean(editingDebt?.currentPeriodPaidByPayment)}
                />
              )}

              <FormSwitchCard<DebtFormData>
                name="autoSyncBudget"
                title="Auto-Sync ke Budget Cicilan"
                description={
                  isMock
                    ? "Angsuran ditambahkan ke budget Cicilan."
                    : "Angsuran otomatis menjadi batas minimal budget Cicilan."
                }
              />

              <AiCalloutBanner badgeLabel="RASIO">
                <Typography variant="caption" color="brand.aiText">
                  {monthlyIncome > 0
                    ? `Rasio cicilan keluarga ${nextDtiPercent}% dari pemasukan`
                    : "Rasio belum tersedia sampai ada pemasukan."}{" "}
                  {monthlyIncome > 0 &&
                    `${formatRupiah(monthlyIncome, { compact: true })} · ${nextDtiPercent < 30 ? "aman (<30%)." : "melebihi batas 30%!"}`}
                </Typography>
              </AiCalloutBanner>
            </Box>
          </FormProvider>
        )}
      </BottomSheet>
      <DialogConfirm
        open={isOpen && confirmOpen && Boolean(editingDebt)}
        title="Hapus Cicilan?"
        description={`Jadwal "${editingDebt?.name ?? ""}" akan dihapus dari daftar cicilan. Pembayaran yang sudah tercatat tetap ada di riwayat dan saldo rekening.`}
        confirmLabel="Ya, Hapus"
        submitting={deleteDebtMutation.isPending}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </>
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
  sectionCard: {
    p: 3.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  categoryRow: { display: "flex", flexWrap: "wrap", gap: 1.5 },
  footerActions: { display: "flex", gap: 2 },
});
// #endregion
