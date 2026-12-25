"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import {
  AmountPresetChips,
  type AmountPresetOption,
} from "@/components/molecules/AmountPresetChips";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FormTileDateField } from "@/components/molecules/FormDatePickerField";
import { FormSwitchCard } from "@/components/molecules/FormSwitchCard";
import { FormTextField } from "@/components/molecules/FormTextField";
import { FormTileSelectField } from "@/components/molecules/TileSelectField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useUsePlannerMutation } from "@/hooks/queries/useBudget";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type PlannerUseFormData,
  plannerUseSchema,
} from "@/schemas/budget.schema";
import { radiusTokens } from "@/theme";
import type { PlannerItem } from "@/types/domain";
import { formatIsoTimestampWib, getReferenceNow } from "@/utils/dateFormat";
import { canUseMock } from "@/utils/featureAvailability";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PlannerUseSheetProps {
  planners: PlannerItem[];
}

const USE_CATEGORY_OPTIONS = [
  { value: "operasional", label: CATEGORY_GROUPS.operasional.label },
  { value: "pendidikan", label: CATEGORY_GROUPS.pendidikan.label },
  { value: "cicilan", label: CATEGORY_GROUPS.cicilan.label },
] as const;
// #endregion

// #region MAIN RENDER
export const PlannerUseSheet = ({ planners }: PlannerUseSheetProps) => {
  const { mode } = useAppWorkspace();
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const { data: accounts = [] } = useAccountsQuery();
  const useMutation = useUsePlannerMutation();

  const isMock = canUseMock(mode);
  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.plannerUse;
  const plannerId = searchParams.get(OVERLAY_PARAM.id);
  const targetPlanner = plannerId
    ? planners.find((item) => item.id === plannerId)
    : undefined;

  const allocatedAccountId = targetPlanner?.accountAllocations?.find((item) =>
    accounts.some((acc) => acc.id === item.accountId),
  )?.accountId;
  const highestBalanceAccountId = [...accounts].sort(
    (a, b) => b.balance - a.balance,
  )[0]?.id;
  const defaultAccountId =
    allocatedAccountId ?? highestBalanceAccountId ?? accounts[0]?.id ?? "";

  const form = useForm<PlannerUseFormData>({
    resolver: zodResolver(plannerUseSchema),
    defaultValues: {
      amount: 0,
      accountId: defaultAccountId,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: formatIsoTimestampWib(
        isMock ? getReferenceNow() : new Date(),
      ),
      note: "",
      archiveAfterUse: false,
    },
  });

  const initializedPlannerIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      initializedPlannerIdRef.current = null;
      return;
    }
    if (
      !targetPlanner ||
      initializedPlannerIdRef.current === targetPlanner.id
    ) {
      return;
    }
    initializedPlannerIdRef.current = targetPlanner.id;
    form.reset({
      amount: targetPlanner.currentAmount,
      accountId: defaultAccountId,
      categoryGroup: "operasional",
      subCategory: "Lainnya",
      occurredAt: formatIsoTimestampWib(
        isMock ? getReferenceNow() : new Date(),
      ),
      note: "",
      archiveAfterUse: false,
    });
  }, [defaultAccountId, form, isMock, isOpen, targetPlanner]);

  useEffect(() => {
    if (
      !isOpen ||
      !defaultAccountId ||
      form.getValues("accountId") ||
      form.getFieldState("accountId").isDirty
    ) {
      return;
    }
    form.setValue("accountId", defaultAccountId);
  }, [defaultAccountId, form, isOpen]);

  const watchedAmount = form.watch("amount") || 0;
  const watchedAccountId = form.watch("accountId");
  const watchedCategory = form.watch("categoryGroup");
  const watchedOccurredAt = form.watch("occurredAt");
  const selectedAccount = accounts.find((acc) => acc.id === watchedAccountId);

  const maxReferenceDate = isMock ? getReferenceNow() : new Date();
  const maxOccurredAt = formatIsoTimestampWib(maxReferenceDate);
  const parsedOccurredMs = watchedOccurredAt
    ? Date.parse(watchedOccurredAt)
    : Number.NaN;
  const isFutureDate =
    !Number.isNaN(parsedOccurredMs) &&
    parsedOccurredMs > maxReferenceDate.getTime();

  const availablePlannerAmount = targetPlanner?.currentAmount ?? 0;
  const remainingAfterUse = Math.max(availablePlannerAmount - watchedAmount, 0);
  const beforePercent =
    targetPlanner && targetPlanner.targetAmount > 0
      ? Math.round(
          (targetPlanner.currentAmount / targetPlanner.targetAmount) * 100,
        )
      : 0;
  const afterPercent =
    targetPlanner && targetPlanner.targetAmount > 0
      ? Math.round((remainingAfterUse / targetPlanner.targetAmount) * 100)
      : 0;

  const exceedsPlannerBalance =
    Boolean(targetPlanner) && watchedAmount > availablePlannerAmount;
  const insufficientBalance =
    Boolean(selectedAccount) && watchedAmount > (selectedAccount?.balance ?? 0);
  const canArchiveAfterUse =
    remainingAfterUse === 0 && watchedAmount > 0 && !exceedsPlannerBalance;

  useEffect(() => {
    if (!canArchiveAfterUse && form.getValues("archiveAfterUse")) {
      form.setValue("archiveAfterUse", false);
    }
  }, [canArchiveAfterUse, form]);

  const presetOptions: AmountPresetOption[] = [];
  if (availablePlannerAmount >= 100) {
    const candidates = [
      { label: "25%", amount: Math.round(availablePlannerAmount * 0.25) },
      { label: "50%", amount: Math.round(availablePlannerAmount * 0.5) },
      { label: "Semua", amount: availablePlannerAmount },
    ];
    for (const candidate of candidates) {
      if (
        candidate.amount >= 100 &&
        !presetOptions.some((item) => item.amount === candidate.amount)
      ) {
        presetOptions.push(candidate);
      }
    }
  }

  const accountOptions = accounts.map((acc) => ({
    value: acc.id,
    label: `${acc.name} · ${formatRupiah(acc.balance, { compact: true })}`,
  }));

  const subCategoryOptions = CATEGORY_GROUPS[watchedCategory].subCategories.map(
    (item) => ({
      value: item,
      label: item,
    }),
  );

  const allocationSummary = targetPlanner?.accountAllocations
    ?.map(
      (item) =>
        `${item.accountName} ${formatRupiah(item.amount, { compact: true })}`,
    )
    .join(" · ");

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!targetPlanner) return;
    try {
      await useMutation.mutateAsync({
        plannerId: targetPlanner.id,
        payload: {
          ...values,
          archiveAfterUse: canArchiveAfterUse
            ? Boolean(values.archiveAfterUse)
            : false,
        },
      });
      showSnackbar(
        `Pemakaian ${formatRupiah(values.amount, { compact: true })} dari ${targetPlanner.name} dicatat`,
        "success",
      );
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : "Gagal mencatat penggunaan dana planner",
        "error",
      );
    }
  });

  return (
    <BottomSheet
      open={isOpen && Boolean(targetPlanner)}
      title="Gunakan Dana Planner"
      subtitle="Catat pemakaian dana terkumpul di luar budget bulanan"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="planner-use-form"
          variant="contained"
          color="primary"
          fullWidth
          disabled={
            accounts.length === 0 ||
            useMutation.isPending ||
            exceedsPlannerBalance ||
            insufficientBalance ||
            isFutureDate ||
            watchedAmount < 100
          }
        >
          Gunakan {formatRupiah(watchedAmount)} dari Planner
        </Button>
      }
    >
      {targetPlanner && (
        <FormProvider {...form}>
          <Box
            id="planner-use-form"
            component="form"
            onSubmit={handleSubmit}
            sx={styles.form}
          >
            <Card sx={styles.previewCard}>
              <Box sx={styles.previewTop}>
                <Typography variant="body2Semibold">
                  {targetPlanner.name}
                </Typography>
                <StatusPill
                  size="sm"
                  tone="info"
                  label={`${beforePercent}% → ${afterPercent}%`}
                />
              </Box>

              <Typography variant="caption" color="text.secondary">
                Tersedia {formatRupiah(targetPlanner.currentAmount)} dari target{" "}
                {formatRupiah(targetPlanner.targetAmount)} ·{" "}
                {targetPlanner.targetMonthLabel}
              </Typography>

              <Box sx={styles.previewTrack}>
                <Box
                  sx={{
                    ...styles.previewBeforeFill,
                    width: `${Math.min(beforePercent, 100)}%`,
                  }}
                />
                <Box
                  sx={{
                    ...styles.previewAfterFill,
                    width: `${Math.min(afterPercent, 100)}%`,
                  }}
                />
              </Box>

              {allocationSummary && (
                <Typography variant="caption" color="primary.main">
                  Tersimpan di: {allocationSummary}
                </Typography>
              )}
            </Card>

            <FormCurrencyCard<PlannerUseFormData>
              name="amount"
              label="NOMINAL DANA DIGUNAKAN"
              labelVariant="overline"
              labelColor="primary.dark"
              tone="pinkTint"
              size="hero"
              footer={
                presetOptions.length > 0 ? (
                  <AmountPresetChips
                    options={presetOptions}
                    activeAmount={watchedAmount}
                    onSelect={(amount) =>
                      form.setValue("amount", amount, { shouldValidate: true })
                    }
                  />
                ) : undefined
              }
            />

            <Box sx={styles.twoColRow}>
              <FormTileSelectField<PlannerUseFormData>
                name="accountId"
                label="Rekening Pembayar"
                options={accountOptions}
                tone="amber"
              />
              <FormTileDateField<PlannerUseFormData>
                name="occurredAt"
                label="Tanggal"
                mode="datetime"
                tone="neutral"
                max={maxOccurredAt}
              />
            </Box>

            <Box sx={styles.twoColRow}>
              <FormTileSelectField<PlannerUseFormData>
                name="categoryGroup"
                label="Kategori"
                options={USE_CATEGORY_OPTIONS}
                tone="blue"
                onValueChange={(value) => {
                  const next = value as PlannerUseFormData["categoryGroup"];
                  form.setValue(
                    "subCategory",
                    CATEGORY_GROUPS[next].subCategories[0] ?? "Lainnya",
                    { shouldValidate: true },
                  );
                }}
              />
              <FormTileSelectField<PlannerUseFormData>
                name="subCategory"
                label="Sub-Kategori"
                options={subCategoryOptions}
                tone="neutral"
              />
            </Box>

            <FormTextField<PlannerUseFormData>
              name="note"
              label="Catatan Penggunaan"
              placeholder="Misal: Bayar tiket liburan / SPP masuk"
              size="small"
            />

            {canArchiveAfterUse && (
              <FormSwitchCard<PlannerUseFormData>
                name="archiveAfterUse"
                title="Arsipkan target setelah digunakan"
                description="Sembunyikan target dari daftar aktif karena seluruh dana sudah terpakai."
              />
            )}

            {isFutureDate && (
              <Alert severity="error">
                Tanggal penggunaan tidak boleh di masa depan.
              </Alert>
            )}

            {exceedsPlannerBalance && (
              <Alert severity="error">
                Nominal melebihi dana terkumpul pada {targetPlanner.name} (
                {formatRupiah(availablePlannerAmount)}).
              </Alert>
            )}

            {!exceedsPlannerBalance && insufficientBalance && (
              <Alert severity="error">
                Saldo {selectedAccount?.name} tidak mencukupi. Pindahkan dana
                lewat Transfer Aset lebih dulu atau catat penggunaan per
                rekening.
              </Alert>
            )}

            {selectedAccount &&
              !isFutureDate &&
              !exceedsPlannerBalance &&
              !insufficientBalance && (
                <AiCalloutBanner badgeLabel="INFO">
                  <Typography variant="caption" color="brand.aiText">
                    Sisa dana {targetPlanner.name} menjadi{" "}
                    {formatRupiah(remainingAfterUse, { compact: true })}.
                    Transaksi dicatat di cashflow tanpa memotong Realisasi
                    Budget maupun batas aman harian bulan ini.
                  </Typography>
                </AiCalloutBanner>
              )}
          </Box>
        </FormProvider>
      )}
    </BottomSheet>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  previewCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.25,
    border: 1,
    borderColor: "divider",
  },
  previewTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  previewTrack: {
    position: "relative",
    height: 7,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.200",
    overflow: "hidden",
  },
  previewBeforeFill: {
    position: "absolute",
    insetBlock: 0,
    left: 0,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.babyPink",
  },
  previewAfterFill: {
    position: "absolute",
    insetBlock: 0,
    left: 0,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  twoColRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1.5,
  },
});
// #endregion
