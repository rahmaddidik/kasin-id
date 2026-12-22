"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { Fragment, useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { StatusPill } from "@/components/atoms/StatusPill";
import { BudgetPercentageField } from "@/components/molecules/BudgetPercentageField";
import { CurrencyInputCard } from "@/components/molecules/CurrencyInputCard";
import { FormTextField } from "@/components/molecules/FormTextField";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { CATEGORY_GROUP_KEYS, CATEGORY_GROUPS } from "@/constants/categories";
import { MODAL_NAME, OVERLAY_PARAM } from "@/constants/overlays";
import { useConfigureBudgetMutation } from "@/hooks/queries/useBudget";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type BudgetConfigureFormData,
  budgetConfigureSchema,
} from "@/schemas/budget.schema";
import { radiusTokens } from "@/theme";
import type { BudgetMonthlyResponse, CategoryGroupKey } from "@/types/domain";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ConfigureBudgetSheetProps {
  budget: BudgetMonthlyResponse;
}

type BudgetMode = "percent" | "amount";

const modes = [
  { value: "percent", label: "Persentase" },
  { value: "amount", label: "Nominal" },
] as const;

const CATEGORY_HINT_MAP: Record<CategoryGroupKey, string> = {
  operasional: "Makan, listrik, bensin, groceries",
  cicilan: "KPR, kendaraan & kartu kredit",
  pendidikan: "SPP sekolah & biaya les anak",
  saving: "Dana darurat & investasi",
};
// #endregion

// #region MAIN RENDER
export const ConfigureBudgetSheet = ({ budget }: ConfigureBudgetSheetProps) => {
  const { searchParams, close } = useOverlayRoute();
  const { showSnackbar } = useSnackbar();
  const [mode, setMode] = useState<BudgetMode>("percent");

  const isOpen =
    searchParams.get(OVERLAY_PARAM.modal) === MODAL_NAME.configureBudget;

  const configureMutation = useConfigureBudgetMutation();

  const findCategoryLimit = (key: CategoryGroupKey): number =>
    budget.categories.find((cat) => cat.key === key)?.limit ?? 0;

  const form = useForm<BudgetConfigureFormData>({
    resolver: zodResolver(budgetConfigureSchema),
    defaultValues: {
      totalLimit: budget.totalLimit,
      operasional: findCategoryLimit("operasional"),
      cicilan: findCategoryLimit("cicilan"),
      pendidikan: findCategoryLimit("pendidikan"),
      saving: findCategoryLimit("saving"),
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    const limits: BudgetConfigureFormData = {
      totalLimit: budget.totalLimit,
      operasional:
        budget.categories.find((cat) => cat.key === "operasional")?.limit ?? 0,
      cicilan:
        budget.categories.find((cat) => cat.key === "cicilan")?.limit ?? 0,
      pendidikan:
        budget.categories.find((cat) => cat.key === "pendidikan")?.limit ?? 0,
      saving: budget.categories.find((cat) => cat.key === "saving")?.limit ?? 0,
    };
    form.reset(limits);
    setMode("percent");
  }, [budget, form, isOpen]);

  const watchedOperasional = form.watch("operasional") || 0;
  const watchedCicilan = form.watch("cicilan") || 0;
  const automaticDebtLimit =
    budget.categories.find((cat) => cat.key === "cicilan")?.automaticLimit ?? 0;
  const watchedPendidikan = form.watch("pendidikan") || 0;
  const watchedSaving = form.watch("saving") || 0;

  const parentValues: Record<CategoryGroupKey, number> = {
    operasional: watchedOperasional,
    cicilan: watchedCicilan,
    pendidikan: watchedPendidikan,
    saving: watchedSaving,
  };

  const totalConfigured =
    watchedOperasional + watchedCicilan + watchedPendidikan + watchedSaving;
  const totalLimit = form.watch("totalLimit") ?? 0;
  const percentMode = mode === "percent" && totalLimit > 0;
  const allocationPercent =
    totalLimit > 0 ? Math.round((totalConfigured / totalLimit) * 100) : 0;
  const remainingLimit = totalLimit - totalConfigured;
  const remainingIncome = budget.monthlyIncome - totalLimit;

  const handleSubmit = form.handleSubmit(async (values) => {
    if (values.cicilan < automaticDebtLimit) {
      form.setError("cicilan", {
        message: `Minimal ${formatRupiah(automaticDebtLimit)} untuk angsuran otomatis.`,
      });
      return;
    }
    try {
      await configureMutation.mutateAsync(values);
      showSnackbar("Konfigurasi budget bulanan disimpan", "success");
      close();
    } catch (error) {
      showSnackbar(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan konfigurasi budget",
        "error",
      );
    }
  });

  return (
    <BottomSheet
      open={isOpen}
      title="Atur Budget Bulanan"
      subtitle="Sesuaikan limit alokasi 4 kategori keluarga"
      onClose={close}
      footer={
        <Button
          type="submit"
          form="configure-budget-form"
          variant="contained"
          color="primary"
          fullWidth
          disabled={configureMutation.isPending}
        >
          Simpan Pengaturan Budget
        </Button>
      }
    >
      <FormProvider {...form}>
        <Box
          id="configure-budget-form"
          component="form"
          onSubmit={handleSubmit}
          sx={styles.form}
        >
          <CurrencyInputCard
            label={`Total Limit Budget · ${budget.periodLabel}`}
            tone="pinkTint"
            size="metric"
            valueColor="primary.main"
            suffixText="/ bln"
            showEditIcon
            value={totalLimit}
            onChange={(value) =>
              form.setValue("totalLimit", value, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            rightSlot={
              <StatusPill
                label={`${allocationPercent}% Teralokasi`}
                tone={remainingLimit < 0 ? "error" : "brand"}
                size="sm"
              />
            }
            footer={
              <Typography variant="caption" color="text.secondary">
                Total pemasukan: {formatRupiah(budget.monthlyIncome)}
              </Typography>
            }
          />

          <SegmentedTabGroup<BudgetMode>
            options={modes}
            value={percentMode ? "percent" : "amount"}
            onChange={setMode}
            ariaLabel="Mode penyesuaian budget"
            variant="surface"
            disabled={totalLimit === 0 || configureMutation.isPending}
          />
          <Typography variant="caption" color="text.secondary">
            {totalLimit === 0
              ? "Isi total limit untuk mengatur kategori dengan persentase."
              : "Persentase dihitung dari total limit budget."}
          </Typography>
          <Card sx={styles.listCard}>
            {CATEGORY_GROUP_KEYS.map((key, index) => {
              const group = CATEGORY_GROUPS[key];
              const sharePct =
                totalLimit > 0
                  ? Math.round((parentValues[key] / totalLimit) * 100)
                  : 0;

              return (
                <Fragment key={key}>
                  {index > 0 && <Divider />}
                  <Box sx={styles.categoryRowBlock}>
                    <Box sx={styles.categoryRowTop}>
                      <Box sx={styles.categoryIdentity}>
                        <Box
                          sx={(theme) => ({
                            ...styles.codeBadge,
                            bgcolor: theme.palette.category[key].bg,
                            color: theme.palette.category[key].text,
                          })}
                        >
                          <Typography variant="labelSemibold" color="inherit">
                            {group.code}
                          </Typography>
                        </Box>
                        <Box sx={styles.textStack}>
                          <Typography variant="body2Semibold">
                            {group.label} ·{" "}
                            {percentMode
                              ? formatRupiah(parentValues[key])
                              : `${sharePct}%`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {key === "cicilan" && automaticDebtLimit > 0
                              ? `Angsuran otomatis: ${formatRupiah(automaticDebtLimit)}`
                              : CATEGORY_HINT_MAP[key]}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={styles.amountField}>
                        {percentMode ? (
                          <BudgetPercentageField<BudgetConfigureFormData>
                            name={key}
                            income={totalLimit}
                            label={`Persentase ${group.label}`}
                          />
                        ) : (
                          <FormTextField<BudgetConfigureFormData>
                            name={key}
                            label={group.label}
                            size="small"
                            hideLabel
                            prefixText="Rp"
                            formatCurrency
                          />
                        )}
                      </Box>
                    </Box>

                    <Box
                      sx={(theme) => ({
                        ...styles.shareTrack,
                        bgcolor:
                          theme.palette.category[key].track ??
                          theme.palette.grey[100],
                      })}
                    >
                      <Box
                        sx={(theme) => ({
                          ...styles.shareFill,
                          width: `${Math.min(sharePct, 100)}%`,
                          bgcolor: theme.palette.category[key].bar,
                        })}
                      />
                    </Box>
                  </Box>
                </Fragment>
              );
            })}
          </Card>

          <Alert
            severity={
              remainingLimit < 0
                ? "error"
                : remainingLimit > 0
                  ? "warning"
                  : "success"
            }
            variant="outlined"
          >
            <Typography variant="body2Semibold">
              {remainingLimit < 0
                ? "Alokasi melebihi limit"
                : remainingLimit > 0
                  ? "Limit belum teralokasi"
                  : "Alokasi sesuai limit"}
            </Typography>
            <Typography variant="body2">
              Total alokasi {formatRupiah(totalConfigured)} ·{" "}
              {allocationPercent}%
              {remainingLimit !== 0 &&
                " · " +
                  formatRupiah(Math.abs(remainingLimit)) +
                  (remainingLimit < 0 ? " melebihi limit" : " tersisa")}
            </Typography>
          </Alert>

          <Box
            sx={
              remainingIncome >= 0 ? styles.surplusBanner : styles.deficitBanner
            }
          >
            <Box sx={styles.textStack}>
              <Typography
                variant="labelSemibold"
                color={remainingIncome >= 0 ? "success.main" : "error.main"}
              >
                {remainingIncome >= 0
                  ? "Pemasukan di Luar Limit Budget"
                  : "Limit Melebihi Pemasukan"}
              </Typography>
              <Typography
                variant="caption"
                color={remainingIncome >= 0 ? "success.main" : "error.main"}
              >
                {remainingIncome >= 0
                  ? `Masuk ke saldo bebas keluarga (${budget.periodLabel})`
                  : "Sesuaikan total limit dengan pemasukan"}
              </Typography>
            </Box>
            <Typography
              variant="body2Semibold"
              color={remainingIncome >= 0 ? "success.main" : "error.main"}
            >
              {remainingIncome >= 0 ? "+" : "-"}
              {formatRupiah(Math.abs(remainingIncome))}
            </Typography>
          </Box>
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
  textStack: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
  listCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  categoryRowBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  categoryRowTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  categoryIdentity: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    minWidth: 0,
    flex: 1,
  },
  codeBadge: {
    width: 34,
    height: 34,
    borderRadius: `${radiusTokens.sm}px`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  amountField: {
    width: 156,
    flexShrink: 0,
  },
  shareTrack: {
    height: 5,
    borderRadius: `${radiusTokens.pill}px`,
    overflow: "hidden",
  },
  shareFill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
  },
  surplusBanner: {
    p: 2.5,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "success.light",
    border: 1,
    borderColor: "success.main",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  deficitBanner: {
    p: 2.5,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "error.light",
    border: 1,
    borderColor: "error.main",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
});
// #endregion
