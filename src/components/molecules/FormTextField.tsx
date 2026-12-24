"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { type ReactNode, useId } from "react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import { formatThousands, parseCurrencyDigits } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface FormTextFieldProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "number" | "password" | "date";
  inputMode?: "numeric";
  required?: boolean;
  staticLabel?: boolean;
  hideLabel?: boolean;
  size?: "small" | "medium";
  multiline?: boolean;
  minRows?: number;
  maxRows?: number;
  prefixText?: string;
  formatCurrency?: boolean;
  nullableCurrency?: boolean;
  disabled?: boolean;
  helperText?: string;
  endAdornment?: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const FormTextField = <T extends FieldValues>({
  name,
  label,
  placeholder,
  type = "text",
  inputMode,
  required = false,
  staticLabel = true,
  hideLabel = false,
  size = "medium",
  multiline = false,
  minRows,
  maxRows,
  prefixText,
  formatCurrency = false,
  nullableCurrency = false,
  disabled = false,
  helperText,
  endAdornment,
}: FormTextFieldProps<T>) => {
  const { control } = useFormContext<T>();
  const id = useId();
  const isNumberOnly = type === "number" && !formatCurrency;
  const isNumeric = formatCurrency || isNumberOnly;

  const slotProps = {
    htmlInput: {
      inputMode: isNumeric ? ("numeric" as const) : inputMode,
      pattern: isNumberOnly ? "[0-9]*" : undefined,
      "aria-label": hideLabel ? label : undefined,
    },
    ...(prefixText || endAdornment
      ? {
          input: {
            ...(prefixText
              ? {
                  startAdornment: (
                    <InputAdornment position="start">
                      {formatCurrency ? (
                        <Typography
                          variant="body2Semibold"
                          color="text.primary"
                        >
                          {prefixText}
                        </Typography>
                      ) : (
                        prefixText
                      )}
                    </InputAdornment>
                  ),
                }
              : {}),
            ...(endAdornment
              ? {
                  endAdornment: (
                    <InputAdornment position="end">
                      {endAdornment}
                    </InputAdornment>
                  ),
                }
              : {}),
          },
        }
      : {}),
  };

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const displayValue = formatCurrency
          ? (nullableCurrency ? field.value != null : Number(field.value) > 0)
            ? formatThousands(Number(field.value))
            : ""
          : isNumberOnly
            ? Number(field.value) > 0
              ? String(field.value)
              : ""
            : (field.value ?? "");

        const inputEl = (
          <TextField
            {...field}
            id={id}
            value={displayValue}
            onChange={(event) => {
              if (formatCurrency) {
                field.onChange(
                  nullableCurrency && event.target.value === ""
                    ? null
                    : parseCurrencyDigits(event.target.value),
                );
                return;
              }
              if (isNumberOnly) {
                const digits = event.target.value.replace(/\D/g, "");
                field.onChange(digits ? Number(digits) : 0);
                return;
              }
              field.onChange(event.target.value);
            }}
            label={staticLabel || hideLabel ? undefined : label}
            placeholder={isNumeric ? (placeholder ?? "0") : placeholder}
            type={isNumeric ? "text" : type}
            size={size}
            multiline={multiline}
            minRows={minRows}
            maxRows={maxRows}
            disabled={disabled}
            required={staticLabel || hideLabel ? false : required}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message ?? helperText}
            slotProps={slotProps}
          />
        );

        if (!staticLabel || hideLabel) {
          return inputEl;
        }

        return (
          <Box sx={styles.fieldGroup}>
            <Typography
              component="label"
              htmlFor={id}
              variant="labelMedium"
              color="textSecondary"
            >
              {label}
              {required ? " *" : ""}
            </Typography>
            {inputEl}
          </Box>
        );
      }}
    />
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
  },
});
// #endregion
