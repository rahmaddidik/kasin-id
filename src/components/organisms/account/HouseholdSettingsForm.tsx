"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ListItem from "@mui/material/ListItem";
import { useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { FormSelectField } from "@/components/molecules/FormSelectField";
import { FormTextField } from "@/components/molecules/FormTextField";
import { useUpdateHouseholdSettings } from "@/hooks/queries/useSettings";
import { useSnackbar } from "@/hooks/useSnackbar";
import {
  type HouseholdSettingsFormData,
  householdSettingsSchema,
} from "@/schemas/settings.schema";
import type { HouseholdSettings } from "@/types/domain";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
interface HouseholdSettingsFormProps {
  settings: HouseholdSettings;
}
// #endregion

// #region MAIN RENDER
export function HouseholdSettingsForm({
  settings,
}: HouseholdSettingsFormProps) {
  const { showSnackbar } = useSnackbar();
  const updateSettings = useUpdateHouseholdSettings();
  const form = useForm<HouseholdSettingsFormData>({
    resolver: zodResolver(householdSettingsSchema),
    defaultValues: {
      householdName: settings.householdName,
      cutoffDay: String(settings.cutoffDay),
      estimatedMonthlyIncome:
        settings.estimatedMonthlyIncome == null
          ? ""
          : String(settings.estimatedMonthlyIncome),
    },
  });

  useEffect(() => {
    form.reset({
      householdName: settings.householdName,
      cutoffDay: String(settings.cutoffDay),
      estimatedMonthlyIncome:
        settings.estimatedMonthlyIncome == null
          ? ""
          : String(settings.estimatedMonthlyIncome),
    });
  }, [
    form,
    settings.householdName,
    settings.cutoffDay,
    settings.estimatedMonthlyIncome,
  ]);

  return (
    <ListItem>
      <FormProvider {...form}>
        <Box
          component="form"
          sx={styles.form}
          onSubmit={form.handleSubmit((values) =>
            updateSettings.mutate(
              {
                householdName: values.householdName,
                cutoffDay: Number(values.cutoffDay),
                estimatedMonthlyIncome:
                  values.estimatedMonthlyIncome === ""
                    ? null
                    : Number(values.estimatedMonthlyIncome),
              },
              {
                onSuccess: () => showSnackbar("Pengaturan buku kas disimpan"),
                onError: () =>
                  showSnackbar("Gagal menyimpan pengaturan buku kas", "error"),
              },
            ),
          )}
        >
          <FormTextField<HouseholdSettingsFormData>
            name="householdName"
            label="Nama Buku Kas"
            required
          />
          <FormSelectField<HouseholdSettingsFormData>
            name="cutoffDay"
            label="Siklus Cut-Off"
            options={Array.from({ length: 31 }, (_, index) => ({
              label: `Tanggal ${index + 1}`,
              value: String(index + 1),
            }))}
            required
          />
          <FormTextField<HouseholdSettingsFormData>
            name="estimatedMonthlyIncome"
            label="Perkiraan pendapatan bulanan (Rp)"
            inputMode="numeric"
          />
          <Button
            type="submit"
            variant="contained"
            fullWidth
            loading={updateSettings.isPending}
            disabled={!form.formState.isDirty}
          >
            Simpan Pengaturan
          </Button>
        </Box>
      </FormProvider>
    </ListItem>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  form: { display: "flex", flexDirection: "column", gap: 2, width: "100%" },
});
// #endregion
