"use client";

// #region IMPORT
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { useState } from "react";
import { type FieldValues, type Path, useController } from "react-hook-form";
import { onboardingAmountFromPercent } from "@/utils/onboarding";

// #endregion

// #region INTERFACE
interface BudgetPercentageFieldProps<T extends FieldValues> {
  name: Path<T>;
  income: number;
  label: string;
}
// #endregion

// #region MAIN RENDER
const percentageInputFormatter = new Intl.NumberFormat("id-ID", {
  useGrouping: false,
  maximumFractionDigits: 1,
});

export function BudgetPercentageField<T extends FieldValues>({
  name,
  income,
  label,
}: BudgetPercentageFieldProps<T>) {
  const { field, fieldState } = useController<T>({ name });
  const [typed, setTyped] = useState<string | null>(null);
  const display = percentageInputFormatter.format(
    (Number(field.value ?? 0) / income) * 100,
  );

  return (
    <TextField
      name={field.name}
      inputRef={field.ref}
      size="small"
      value={typed ?? display}
      onBlur={() => {
        setTyped(null);
        field.onBlur();
      }}
      onChange={(event) => {
        const text = event.target.value;
        const amount = onboardingAmountFromPercent(income, text);
        if (amount === null) return;
        setTyped(text);
        field.onChange(amount);
      }}
      error={Boolean(fieldState.error)}
      helperText={fieldState.error?.message}
      slotProps={{
        htmlInput: {
          inputMode: "decimal",
          "aria-label": label,
        },
        input: {
          endAdornment: <InputAdornment position="end">%</InputAdornment>,
        },
      }}
      fullWidth
    />
  );
}

// #endregion

// #region STYLES
// #endregion
