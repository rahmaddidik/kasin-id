"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { AmountPresetChips } from "@/components/molecules/AmountPresetChips";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FormTileSelectField } from "@/components/molecules/TileSelectField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { PLANNER_DEPOSIT_PRESETS } from "@/constants/budget";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useDepositPlannerMutation } from "@/hooks/queries/useBudget";
import { useAccountsQuery } from "@/hooks/queries/useTransactions";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type PlannerDepositFormData,
  plannerDepositSchema,
} from "@/schemas/budget.schema";
import { radiusTokens } from "@/theme";
import type { PlannerItem } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PlannerDepositSheetProps {
  planners: PlannerItem[];
  savingRealized: number;
  savingAvailableQuota: number;
}
// #endregion

// #region MAIN RENDER
export const PlannerDepositSheet = ({
  planners,
  savingRealized,
  savingAvailableQuota,
}: PlannerDepositSheetProps) => {
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const { data: accounts = [] } = useAccountsQuery();
  const depositMutation = useDepositPlannerMutation();

  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.plannerDeposit;
  const plannerId = searchParams.get(OVERLAY_PARAM.id);
  const targetPlanner = plannerId
    ? planners.find((item) => item.id === plannerId)
    : undefined;

  const defaultSourceId =
    accounts.find((acc) => acc.kind === "bank")?.id ?? accounts[0]?.id ?? "";
  const defaultTargetId =
    accounts.find(
      (acc) => acc.kind === "investment" && acc.id !== defaultSourceId,
    )?.id ??
    accounts.find((acc) => acc.id !== defaultSourceId)?.id ??
    "";

  const form = useForm<PlannerDepositFormData>({
    resolver: zodResolver(plannerDepositSchema),
    defaultValues: {
      amount: 1_000_000,
      sourceAccountId: defaultSourceId,
      targetAccountId: defaultTargetId,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const suggested =
      savingAvailableQuota >= 1_000_000
        ? 1_000_000
        : Math.max(savingAvailableQuota, 250_000);
    form.reset({
      amount: suggested,
      sourceAccountId: defaultSourceId,
      targetAccountId: defaultTargetId,
    });
  }, [defaultSourceId, defaultTargetId, form, isOpen, savingAvailableQuota]);

  const watchedAmount = form.watch("amount") || 0;
  const watchedSourceId = form.watch("sourceAccountId");
  const watchedTargetId = form.watch("targetAccountId");

  const sourceAccount = accounts.find((acc) => acc.id === watchedSourceId);
  const targetAccount = accounts.find((acc) => acc.id === watchedTargetId);

  const beforePercent =
    targetPlanner && targetPlanner.targetAmount > 0
      ? Math.round(
          (targetPlanner.currentAmount / targetPlanner.targetAmount) * 100,
        )
      : 0;
  const projectedAmount = (targetPlanner?.currentAmount ?? 0) + watchedAmount;
  const afterPercent =
    targetPlanner && targetPlanner.targetAmount > 0
      ? Math.round((projectedAmount / targetPlanner.targetAmount) * 100)
      : 0;

  const maxAvailableAmount = Math.max(
    Math.min(
      savingAvailableQuota > 0 ? savingAvailableQuota : 1_000_000,
      sourceAccount?.balance ?? savingAvailableQuota,
    ),
    10_000,
  );
  const remainingQuotaAfter = savingAvailableQuota - watchedAmount;

  const notEnoughAccounts = accounts.length < 2;
  const sameAccountSelected =
    Boolean(watchedSourceId) && watchedSourceId === watchedTargetId;
  const insufficientBalance =
    Boolean(sourceAccount) && watchedAmount > (sourceAccount?.balance ?? 0);
  const exceedsQuota =
    savingAvailableQuota > 0 && watchedAmount > savingAvailableQuota;

  const presetOptions = [
    ...PLANNER_DEPOSIT_PRESETS,
    {
      label: `Maks ${formatRupiah(maxAvailableAmount, { compact: true, withoutPrefix: true })}`,
      amount: maxAvailableAmount,
    },
  ];

  const sourceOptions = accounts.map((acc) => ({
    value: acc.id,
    label: `${acc.name} · ${formatRupiah(acc.balance, { compact: true })}`,
  }));

  const targetOptions = accounts.map((acc) => ({
    value: acc.id,
    label: acc.name,
  }));

  const handleSubmit = form.handleSubmit(async (values) => {
    if (!targetPlanner) return;
    try {
      await depositMutation.mutateAsync({
        plannerId: targetPlanner.id,
        payload: values,
      });
      showSnackbar(
        `Setor ${formatRupiah(values.amount, { compact: true })} ke ${targetPlanner.name} berhasil`,
        "success",
      );
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error ? error.message : "Gagal menyetor dana planner",
        "error",
      );
    }
  });

  return (
    <BottomSheet
      open={isOpen && Boolean(targetPlanner)}
      title="Setor ke Target Planner"
      subtitle="Alokasikan dari pos Budget Saving bulan ini"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="planner-deposit-form"
          variant="contained"
          color="primary"
          fullWidth
          disabled={
            notEnoughAccounts ||
            depositMutation.isPending ||
            sameAccountSelected ||
            insufficientBalance ||
            watchedAmount < 10_000
          }
        >
          Setor {formatRupiah(watchedAmount)} ke Planner
        </Button>
      }
    >
      {targetPlanner && (
        <FormProvider {...form}>
          <Box
            id="planner-deposit-form"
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
                  tone="success"
                  label={`${beforePercent}% → ${afterPercent}%`}
                />
              </Box>

              <Typography variant="caption" color="text.secondary">
                Terkumpul {formatRupiah(targetPlanner.currentAmount)} dari
                target {formatRupiah(targetPlanner.targetAmount)} ·{" "}
                {targetPlanner.targetMonthLabel}
              </Typography>

              <Box sx={styles.previewTrack}>
                <Box
                  sx={{
                    ...styles.previewAfterFill,
                    width: `${Math.min(afterPercent, 100)}%`,
                  }}
                />
                <Box
                  sx={{
                    ...styles.previewBeforeFill,
                    width: `${Math.min(beforePercent, 100)}%`,
                  }}
                />
              </Box>
            </Card>

            <FormCurrencyCard<PlannerDepositFormData>
              name="amount"
              label="NOMINAL SETORAN BULAN INI"
              labelVariant="overline"
              labelColor="primary.dark"
              tone="pinkTint"
              size="hero"
              footer={
                <AmountPresetChips
                  options={presetOptions}
                  activeAmount={watchedAmount}
                  onSelect={(amount) =>
                    form.setValue("amount", amount, { shouldValidate: true })
                  }
                />
              }
            />

            <Card sx={styles.sourceBannerCard}>
              <Box sx={styles.sourceBannerTop}>
                <Box sx={styles.textStack}>
                  <Typography variant="labelSemibold" color="success.main">
                    Sumber: Budget Saving Bulan Ini
                  </Typography>
                  <Typography variant="caption" color="success.main">
                    Terpakai {formatRupiah(savingRealized, { compact: true })} ·
                    Tersedia {formatRupiah(savingAvailableQuota)}
                  </Typography>
                </Box>
                {targetAccount && (
                  <Chip
                    variant="outlined"
                    size="small"
                    label={targetAccount.name.split(" ")[0]}
                    sx={styles.targetChipBadge}
                  />
                )}
              </Box>

              <Box sx={styles.twoColRow}>
                <FormTileSelectField<PlannerDepositFormData>
                  name="sourceAccountId"
                  label="Dari Rekening"
                  options={sourceOptions}
                  tone="white"
                />
                <FormTileSelectField<PlannerDepositFormData>
                  name="targetAccountId"
                  label="Simpan ke Akun"
                  options={targetOptions}
                  tone="white"
                />
              </Box>
            </Card>

            {notEnoughAccounts && (
              <Alert severity="info">
                Tambahkan minimal 2 akun aset untuk menyetor dana ke planner.
              </Alert>
            )}

            {sameAccountSelected && !notEnoughAccounts && (
              <Alert severity="error">
                Rekening sumber dan tujuan saving harus berbeda.
              </Alert>
            )}

            {insufficientBalance && (
              <Alert severity="error">
                Saldo {sourceAccount?.name} tidak mencukupi untuk setoran ini.
              </Alert>
            )}

            {!sameAccountSelected && !insufficientBalance && exceedsQuota && (
              <Alert severity="warning">
                Nominal melebihi sisa kuota Saving Budget bulan ini (
                {formatRupiah(savingAvailableQuota)}). Tetap dapat disetor,
                namun kategori Saving akan melewati batas bulanan.
              </Alert>
            )}

            {sourceAccount && targetAccount && !sameAccountSelected && (
              <AiCalloutBanner badgeLabel="SYNC">
                <Typography variant="caption" color="brand.aiText">
                  Setelah setor: {targetPlanner.name} menjadi{" "}
                  {formatRupiah(projectedAmount, { compact: true })} (
                  {afterPercent}%) &amp; sisa kuota Saving{" "}
                  {remainingQuotaAfter >= 0
                    ? formatRupiah(remainingQuotaAfter, { compact: true })
                    : `-${formatRupiah(Math.abs(remainingQuotaAfter), { compact: true })}`}
                  .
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
  textStack: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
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
  previewAfterFill: {
    position: "absolute",
    insetBlock: 0,
    left: 0,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.babyPink",
  },
  previewBeforeFill: {
    position: "absolute",
    insetBlock: 0,
    left: 0,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  sourceBannerCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    bgcolor: "success.light",
    border: 1,
    borderColor: "success.main",
  },
  sourceBannerTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  targetChipBadge: {
    borderRadius: `${radiusTokens.sm}px`,
    borderColor: "success.main",
    color: "success.main",
    height: 26,
  },
  twoColRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1.5,
  },
});
// #endregion
