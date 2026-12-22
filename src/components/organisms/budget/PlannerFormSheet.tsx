"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { PlannerIcon } from "@/components/atoms/PlannerIcon";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { AmountPresetChips } from "@/components/molecules/AmountPresetChips";
import { FormCurrencyCard } from "@/components/molecules/CurrencyInputCard";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { FormTextField } from "@/components/molecules/FormTextField";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { DialogConfirm } from "@/components/organisms/DialogConfirm";
import {
  PLANNER_ICON_OPTIONS,
  PLANNER_TARGET_PRESETS,
} from "@/constants/budget";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import {
  useCreatePlannerMutation,
  useDeletePlannerMutation,
  useUpdatePlannerMutation,
} from "@/hooks/queries/useBudget";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type PlannerFormData,
  plannerFormSchema,
} from "@/schemas/budget.schema";
import { radiusTokens } from "@/theme";
import type { PlannerItem } from "@/types/domain";
import { estimateTargetMonthLabel } from "@/utils/budgetAllocation";
import {
  diffMonthsFromTargetLabel,
  getReferenceNow,
  getTargetMonthOptions,
} from "@/utils/dateFormat";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PlannerFormSheetProps {
  planners: PlannerItem[];
  savingAvailableQuota: number;
}
// #endregion

// #region MAIN RENDER
export const PlannerFormSheet = ({
  planners,
  savingAvailableQuota,
}: PlannerFormSheetProps) => {
  const { mode } = useAppWorkspace();
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const baseDate = mode === "demo" ? getReferenceNow() : new Date();

  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.plannerForm;
  const editId = searchParams.get(OVERLAY_PARAM.id);
  const editingPlanner = editId
    ? planners.find((item) => item.id === editId)
    : undefined;

  const createMutation = useCreatePlannerMutation();
  const updateMutation = useUpdatePlannerMutation();
  const deleteMutation = useDeletePlannerMutation();

  const form = useForm<PlannerFormData>({
    resolver: zodResolver(plannerFormSchema),
    defaultValues: {
      name: "",
      description: "",
      iconKey: "education",
      targetAmount: 15_000_000,
      monthsRemaining: 13,
      targetMonthLabel: estimateTargetMonthLabel(13, baseDate),
      note: "",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const referenceDate = mode === "demo" ? getReferenceNow() : new Date();
    if (editingPlanner) {
      form.reset({
        name: editingPlanner.name,
        description: editingPlanner.description,
        iconKey: editingPlanner.iconKey,
        targetAmount: editingPlanner.targetAmount,
        monthsRemaining: editingPlanner.monthsRemaining,
        targetMonthLabel: editingPlanner.targetMonthLabel,
        note: editingPlanner.note ?? "",
      });
    } else {
      form.reset({
        name: "",
        description: "",
        iconKey: "education",
        targetAmount: 15_000_000,
        monthsRemaining: 13,
        targetMonthLabel: estimateTargetMonthLabel(13, referenceDate),
        note: "",
      });
    }
  }, [editingPlanner, form, isOpen, mode]);

  const watchedIcon = form.watch("iconKey");
  const watchedTargetAmount = form.watch("targetAmount") || 0;
  const watchedMonths = Math.max(form.watch("monthsRemaining") || 1, 1);
  const watchedMonthLabel = form.watch("targetMonthLabel");
  const targetMonthOptions = getTargetMonthOptions(
    watchedMonthLabel,
    120,
    baseDate,
  );

  const alreadyCollected = editingPlanner?.currentAmount ?? 0;
  const remainingNeed = Math.max(watchedTargetAmount - alreadyCollected, 0);
  const recommendedMonthly = Math.ceil(remainingNeed / watchedMonths);
  const fitsMonthlyQuota = recommendedMonthly <= savingAvailableQuota;

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      if (editingPlanner) {
        await updateMutation.mutateAsync({
          plannerId: editingPlanner.id,
          payload: values,
        });
        showSnackbar("Target planner diperbarui", "success");
      } else {
        await createMutation.mutateAsync(values);
        showSnackbar("Target planner baru ditambahkan", "success");
      }
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan target planner",
        "error",
      );
    }
  });

  const handleDelete = async () => {
    if (!editingPlanner) return;
    try {
      await deleteMutation.mutateAsync(editingPlanner.id);
      setConfirmOpen(false);
      showSnackbar("Target planner dihapus", "success");
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : "Gagal menghapus target planner",
        "error",
      );
    }
  };

  return (
    <>
      <BottomSheet
        open={isOpen}
        title={editingPlanner ? "Edit Target Planner" : "Tambah Target Planner"}
        subtitle="Rencanakan target dana keluarga"
        onClose={close}
        footer={
          <Box sx={styles.footerActions}>
            {editingPlanner && (
              <Button
                type="button"
                variant="outlined"
                color="error"
                onClick={() => setConfirmOpen(true)}
                disabled={deleteMutation.isPending}
              >
                Hapus
              </Button>
            )}
            <Button
              type="submit"
              form="planner-form"
              variant="contained"
              color="primary"
              fullWidth
              disabled={createMutation.isPending || updateMutation.isPending}
            >
              {editingPlanner ? "Simpan Perubahan" : "Simpan Target Planner"}
            </Button>
          </Box>
        }
      >
        <FormProvider {...form}>
          <Box
            id="planner-form"
            component="form"
            onSubmit={handleSubmit}
            sx={styles.form}
          >
            <Card sx={styles.sectionCard}>
              <Typography variant="overline" color="text.secondary">
                NAMA &amp; IKON TARGET
              </Typography>

              <Box sx={styles.iconRow}>
                {PLANNER_ICON_OPTIONS.map((option) => {
                  const selected = watchedIcon === option.key;
                  return (
                    <ChoiceChip
                      key={option.key}
                      selected={selected}
                      tone="pink"
                      icon={<PlannerIcon iconKey={option.key} size={16} />}
                      onClick={() => form.setValue("iconKey", option.key)}
                      label={option.label}
                    />
                  );
                })}
              </Box>

              <FormTextField<PlannerFormData>
                name="name"
                label="Nama Target"
                placeholder="Contoh: Dana Pendidikan TK Anak"
                staticLabel
                size="small"
                required
              />

              <FormTextField<PlannerFormData>
                name="description"
                label="Deskripsi Rincian"
                placeholder="Contoh: Biaya pangkal & perlengkapan sekolah"
                staticLabel
                size="small"
                multiline
                minRows={2}
                required
              />
            </Card>

            <FormCurrencyCard<PlannerFormData>
              name="targetAmount"
              label="TARGET DANA DIBUTUHKAN"
              labelVariant="overline"
              labelColor="primary.dark"
              tone="pinkTint"
              size="hero"
              rightSlot={
                <Typography variant="caption" color="text.secondary">
                  Bebas ubah kapan saja
                </Typography>
              }
              footer={
                <AmountPresetChips
                  options={PLANNER_TARGET_PRESETS}
                  activeAmount={watchedTargetAmount}
                  onSelect={(amount) =>
                    form.setValue("targetAmount", amount, {
                      shouldValidate: true,
                    })
                  }
                />
              }
            />

            <Card sx={styles.sectionCard}>
              <Box sx={styles.estimateGrid}>
                <Box sx={styles.estimateNeutralBox}>
                  <Typography variant="overline" color="text.secondary">
                    ESTIMASI TERCAPAI
                  </Typography>
                  <Typography variant="body2Semibold">
                    {watchedMonthLabel ||
                      estimateTargetMonthLabel(watchedMonths, baseDate)}{" "}
                    · {watchedMonths} bln
                  </Typography>
                </Box>
                <Box sx={styles.estimateSuccessBox}>
                  <Typography variant="overline" color="success.main">
                    REKOMENDASI / BLN
                  </Typography>
                  <Typography variant="body2Semibold" color="success.main">
                    {formatRupiah(recommendedMonthly)}
                  </Typography>
                </Box>
              </Box>

              <Box sx={styles.twoColRow}>
                <FormTextField<PlannerFormData>
                  name="monthsRemaining"
                  label="Durasi (Bulan)"
                  type="number"
                  staticLabel
                  size="small"
                  required
                />
                <FormSelectField<PlannerFormData>
                  name="targetMonthLabel"
                  label="Estimasi Bulan"
                  options={targetMonthOptions}
                  native
                  size="small"
                  required
                  onValueChange={(nextLabel) => {
                    const diff = diffMonthsFromTargetLabel(nextLabel, baseDate);
                    if (diff !== null) {
                      form.setValue("monthsRemaining", diff, {
                        shouldValidate: true,
                      });
                    }
                  }}
                />
              </Box>

              <Button
                type="button"
                onClick={() =>
                  form.setValue(
                    "targetMonthLabel",
                    estimateTargetMonthLabel(watchedMonths, baseDate),
                    { shouldValidate: true },
                  )
                }
                variant="inline"
                size="small"
                sx={styles.syncMonthLink}
              >
                Sesuaikan estimasi otomatis (+{watchedMonths} bln:{" "}
                {estimateTargetMonthLabel(watchedMonths, baseDate)})
              </Button>

              <FormTextField<PlannerFormData>
                name="note"
                label="Catatan Rencana (Opsional)"
                placeholder="Prioritas atau rekening khusus tujuan ini"
                staticLabel
                size="small"
                multiline
                minRows={2}
              />
            </Card>

            <AiCalloutBanner badgeLabel="AI PLAN">
              <Typography variant="caption" color="brand.aiText">
                {fitsMonthlyQuota
                  ? `Sesuai sisa kuota Saving (${formatRupiah(savingAvailableQuota, { compact: true })}/bln).`
                  : `Melebihi sisa kuota Saving (${formatRupiah(savingAvailableQuota, { compact: true })}/bln).`}
              </Typography>
            </AiCalloutBanner>
          </Box>
        </FormProvider>
      </BottomSheet>

      <DialogConfirm
        open={confirmOpen}
        title="Hapus Target Planner?"
        description={`Target "${editingPlanner?.name ?? ""}" akan dihapus dari daftar perencanaan.`}
        confirmLabel="Hapus Target"
        submitting={deleteMutation.isPending}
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
    gap: 2,
  },
  sectionCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  iconRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
  estimateGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
  estimateNeutralBox: {
    p: 3,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  estimateSuccessBox: {
    p: 3,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "success.light",
    border: 1,
    borderColor: "success.main",
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  twoColRow: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 1.5,
  },
  syncMonthLink: {
    alignSelf: "flex-start",
  },
  footerActions: {
    display: "flex",
    gap: 1.5,
  },
});
// #endregion
