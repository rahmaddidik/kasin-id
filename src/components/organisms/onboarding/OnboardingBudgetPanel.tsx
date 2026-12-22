"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { BudgetPercentageField } from "@/components/molecules/BudgetPercentageField";
import { FormTextField } from "@/components/molecules/FormTextField";
import { SegmentedTabGroup } from "@/components/molecules/SegmentedTabGroup";
import { CATEGORY_GROUPS } from "@/constants/categories";
import { ONBOARDING_BUDGET_KEYS } from "@/constants/onboarding";
import {
  type OnboardingBudget,
  onboardingBudgetSchema,
} from "@/schemas/onboarding.schema";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import {
  onboardingBudgetTotal,
  recommendOnboardingBudget,
} from "@/utils/onboarding";
import type { OnboardingPanelProps } from "./OnboardingBasicSteps";
import { OnboardingStepLayout } from "./OnboardingStepLayout";

// #endregion

// #region INTERFACE
type BudgetMode = "percent" | "amount";

// #endregion

// #region MAIN RENDER
const formId = "onboarding-budget";
const percentageFormatter = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 1,
});

const modes = [
  { value: "percent", label: "Persentase" },
  { value: "amount", label: "Nominal" },
] as const;

export function OnboardingBudgetPanel({
  progress,
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  const { income, budget } = progress.draft;
  const [editing, setEditing] = useState(
    !income || budget?.source === "manual",
  );
  const [mode, setMode] = useState<BudgetMode>("percent");
  const percentMode = editing && Boolean(income) && mode === "percent";
  const suggested = recommendOnboardingBudget(income ?? 0);
  const form = useForm<OnboardingBudget>({
    resolver: zodResolver(onboardingBudgetSchema),
    defaultValues: budget?.limits ?? suggested,
  });
  const values = useWatch({ control: form.control });
  const displayed = editing ? values : suggested;
  const total = onboardingBudgetTotal(displayed);
  const remaining = income ? income - total : null;
  const overage = remaining !== null && remaining < 0 ? -remaining : 0;

  const back = () => {
    const parsed = onboardingBudgetSchema.safeParse(form.getValues());
    onCommand({
      action: "back",
      edited:
        editing && form.formState.isDirty && parsed.success
          ? { kind: "budget", values: parsed.data }
          : undefined,
    });
  };

  return (
    <OnboardingStepLayout
      step="budget"
      title={editing ? "Atur budget bulanan" : "Saran budget bulanan"}
      description={
        editing
          ? percentMode
            ? "Ubah persentase untuk setiap pos."
            : "Masukkan nominal untuk setiap pos."
          : "Dihitung dari perkiraan pendapatanmu. Sesuaikan dengan kebutuhan keluargamu."
      }
      primary={editing ? "Simpan budget" : "Pakai rekomendasi"}
      formId={editing ? formId : undefined}
      onContinue={
        editing ? undefined : () => onCommand({ action: "recommend" })
      }
      secondary={{
        label: "Atur nanti",
        onClick: () => onCommand({ action: "skip" }),
      }}
      onBack={back}
      busy={busy}
      primaryDisabled={overage > 0}
      error={error}
    >
      {income ? (
        <Typography variant="body2Semibold" color="textSecondary">
          Pendapatan bulanan · {formatRupiah(income)}
        </Typography>
      ) : null}
      {editing && income ? (
        <SegmentedTabGroup<BudgetMode>
          options={modes}
          value={mode}
          onChange={setMode}
          ariaLabel="Mode penyesuaian budget"
          variant="surface"
          disabled={busy}
        />
      ) : null}
      <FormProvider {...form}>
        <Card
          component="form"
          id={formId}
          noValidate
          onSubmit={form.handleSubmit((amounts) => {
            if (income && onboardingBudgetTotal(amounts) > income) return;
            onCommand({
              action: "save",
              edited: { kind: "budget", values: amounts },
            });
          })}
          sx={styles.card}
        >
          {ONBOARDING_BUDGET_KEYS.map((key, index) => (
            <Box key={key}>
              {index > 0 && <Divider />}
              <Box sx={styles.row}>
                <Box sx={[styles.dot, { bgcolor: `category.${key}.bar` }]} />
                <Box>
                  <Typography variant="subtitle2">
                    {CATEGORY_GROUPS[key].label}
                  </Typography>
                  {income ? (
                    <Typography variant="caption" color="textSecondary">
                      {percentMode
                        ? formatRupiah(displayed[key] ?? 0)
                        : percentageFormatter.format(
                            (displayed[key] ?? 0) / income,
                          )}
                    </Typography>
                  ) : null}
                </Box>
                {percentMode && income ? (
                  <Box sx={styles.percentField}>
                    <BudgetPercentageField<OnboardingBudget>
                      name={key}
                      income={income}
                      label={`Persentase ${CATEGORY_GROUPS[key].label}`}
                    />
                  </Box>
                ) : editing ? (
                  <FormTextField<OnboardingBudget>
                    name={key}
                    label={`Budget ${CATEGORY_GROUPS[key].label}`}
                    hideLabel
                    prefixText="Rp"
                    formatCurrency
                    size="small"
                  />
                ) : (
                  <Typography variant="body2Semibold" align="right">
                    {formatRupiah(displayed[key] ?? 0)}
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Card>
      </FormProvider>
      <Alert
        severity={overage > 0 ? "error" : "info"}
        variant="outlined"
        icon={false}
        sx={[styles.summary, overage > 0 && styles.summaryError]}
      >
        <Box sx={styles.summaryRow}>
          <Typography variant="body2Semibold">
            Total alokasi
            {income ? ` · ${percentageFormatter.format(total / income)}` : ""}
          </Typography>
          <Typography variant="body2Semibold" align="right" noWrap>
            {formatRupiah(total)}
          </Typography>
        </Box>
        {remaining !== null && (
          <Box sx={styles.summaryRow}>
            <Typography
              variant={overage > 0 ? "body2Semibold" : "body2"}
              color={overage > 0 ? "error" : "inherit"}
            >
              {overage > 0 ? "Melebihi pendapatan" : "Belum dialokasikan"}
            </Typography>
            <Typography
              variant="body2Semibold"
              color={overage > 0 ? "error" : "inherit"}
              align="right"
              noWrap
            >
              {formatRupiah(Math.abs(remaining))}
            </Typography>
          </Box>
        )}
      </Alert>
      {!editing && (
        <Button
          variant="outlined"
          size="large"
          disabled={busy}
          onClick={() => setEditing(true)}
        >
          Sesuaikan
        </Button>
      )}
    </OnboardingStepLayout>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: { px: 3 },
  percentField: { maxWidth: (theme) => theme.spacing(25), justifySelf: "end" },
  summary: {
    bgcolor: "grey.50",
    color: "text.primary",
    borderColor: "transparent",
    "& .MuiAlert-message": { width: "100%" },
  },
  summaryError: { bgcolor: "error.light", borderColor: "error.main" },
  summaryRow: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) auto",
    alignItems: "baseline",
    gap: 2,
  },
  row: {
    display: "grid",
    gridTemplateColumns: "auto minmax(0, 1fr) minmax(0, 1.2fr)",
    alignItems: "center",
    gap: 2,
    minHeight: 58,
    py: 2,
  },
  dot: { width: 8, height: 8, borderRadius: "50%" },
});
// #endregion
