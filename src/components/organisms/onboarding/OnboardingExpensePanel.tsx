"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Typography from "@mui/material/Typography";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { FormTextField } from "@/components/molecules/FormTextField";
import { CATEGORY_GROUPS } from "@/constants/categories";
import {
  type OnboardingExpense,
  onboardingExpenseSchema,
} from "@/schemas/onboarding.schema";
import { radiusTokens } from "@/theme";
import { formatRupiah } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { onboardingDate } from "@/utils/onboarding";
import type { OnboardingPanelProps } from "./OnboardingBasicSteps";
import { OnboardingStepLayout } from "./OnboardingStepLayout";

// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
const formId = "onboarding-expense";
const options = (["operasional", "cicilan", "pendidikan"] as const).map(
  (value) => ({
    value,
    label: CATEGORY_GROUPS[value].label,
  }),
);

export function OnboardingExpensePanel({
  progress,
  busy,
  error,
  onCommand,
}: OnboardingPanelProps) {
  const { asset, expense } = progress.draft;
  const form = useForm<OnboardingExpense>({
    resolver: zodResolver(onboardingExpenseSchema),
    defaultValues: expense ?? {
      amount: 0,
      categoryGroup: "operasional",
      date: onboardingDate(new Date(), progress.timezone),
      title: "",
      includedInBalance: true,
    },
  });
  const { amount, includedInBalance } = useWatch({ control: form.control });
  const balance = asset?.balance ?? 0;
  const preview = includedInBalance ? balance : balance - (amount ?? 0);
  const back = () => {
    const parsed = onboardingExpenseSchema.safeParse(form.getValues());
    onCommand({
      action: "back",
      edited: parsed.success
        ? { kind: "first_expense", values: parsed.data }
        : undefined,
    });
  };

  return (
    <OnboardingStepLayout
      step="first_expense"
      title="Mau catat transaksi terakhirmu?"
      description={asset ? `Pengeluaran dari ${asset.name}` : undefined}
      primary="Simpan dan lanjut"
      formId={formId}
      secondary={{
        label: "Lewati",
        onClick: () => onCommand({ action: "skip" }),
      }}
      onBack={back}
      busy={busy}
      error={error}
    >
      <FormProvider {...form}>
        <Box
          component="form"
          id={formId}
          noValidate
          sx={styles.form}
          onSubmit={form.handleSubmit((values) =>
            onCommand({
              action: "save",
              edited: { kind: "first_expense", values },
            }),
          )}
        >
          <FormTextField<OnboardingExpense>
            name="amount"
            label="Nominal"
            prefixText="Rp"
            formatCurrency
          />
          <Box sx={styles.fields}>
            <FormSelectField<OnboardingExpense>
              name="categoryGroup"
              label="Kategori"
              options={options}
            />
            <FormTextField<OnboardingExpense>
              name="date"
              label="Tanggal"
              type="date"
            />
          </Box>
          <FormTextField<OnboardingExpense>
            name="title"
            label="Nama transaksi (opsional)"
            placeholder="Makan siang"
          />
          <Box sx={styles.form}>
            <Typography variant="subtitle2" id="onboarding-expense-balancing">
              Sudah termasuk dalam saldo tadi?
            </Typography>
            <Controller
              control={form.control}
              name="includedInBalance"
              render={({ field }) => (
                <RadioGroup
                  aria-labelledby="onboarding-expense-balancing"
                  value={field.value ? "included" : "excluded"}
                  onChange={(_, value) => field.onChange(value === "included")}
                  sx={styles.options}
                >
                  <FormControlLabel
                    sx={styles.option}
                    value="included"
                    control={<Radio size="small" />}
                    label="Sudah termasuk"
                  />
                  <FormControlLabel
                    sx={styles.option}
                    value="excluded"
                    control={<Radio size="small" />}
                    label="Belum, kurangi saldo"
                  />
                </RadioGroup>
              )}
            />
          </Box>
          <Alert severity={preview < 0 ? "warning" : "info"} icon={false}>
            {preview < 0
              ? "Pengeluaran melebihi saldo aset utama."
              : `Saldo ${includedInBalance ? "tetap" : "menjadi"} ${formatRupiah(preview)}`}
          </Alert>
        </Box>
      </FormProvider>
    </OnboardingStepLayout>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: { display: "grid", gap: 3 },
  fields: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    gap: 3,
  },
  options: { gap: 1.5 },
  option: {
    margin: 0,
    minHeight: 44,
    border: "1px solid",
    borderColor: "divider",
    borderRadius: `${radiusTokens.md}px`,
    "&:has(.Mui-checked)": {
      bgcolor: "brand.pinkWash",
      borderColor: "primary.main",
    },
  },
});
// #endregion
