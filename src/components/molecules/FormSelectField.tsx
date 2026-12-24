"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ChevronDown } from "lucide-react";
import { useId } from "react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface FormSelectOption {
  label: string;
  value: string;
}

export interface FormSelectFieldProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  options: readonly FormSelectOption[];
  required?: boolean;
  staticLabel?: boolean;
  hideLabel?: boolean;
  size?: "small" | "medium";
  native?: boolean;
  disabled?: boolean;
  helperText?: string;
  onValueChange?: (value: string) => void;
}

interface SelectChevronProps {
  className?: string;
}
// #endregion

// #region MAIN RENDER
const SelectChevron = ({ className }: SelectChevronProps) => (
  <ChevronDown className={className} size={16} />
);

export const FormSelectField = <T extends FieldValues>({
  name,
  label,
  options,
  required = false,
  staticLabel = true,
  hideLabel = false,
  size = "medium",
  native = false,
  disabled = false,
  helperText,
  onValueChange,
}: FormSelectFieldProps<T>) => {
  const { control } = useFormContext<T>();
  const id = useId();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const selectEl = (
          <TextField
            {...field}
            id={id}
            value={field.value ?? ""}
            onChange={(event) => {
              field.onChange(event.target.value);
              onValueChange?.(event.target.value);
            }}
            select
            size={size}
            disabled={disabled}
            label={staticLabel || hideLabel ? undefined : label}
            required={staticLabel || hideLabel ? false : required}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message ?? helperText}
            slotProps={{
              select: {
                native,
                IconComponent: SelectChevron,
                inputProps: {
                  "aria-label": staticLabel || hideLabel ? label : undefined,
                },
              },
            }}
          >
            {native
              ? options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))
              : options.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
          </TextField>
        );

        if (!staticLabel || hideLabel) {
          return selectEl;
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
            {selectEl}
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
