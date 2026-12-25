"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Calendar, Clock } from "lucide-react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import type { TileSelectTone } from "@/components/molecules/TileSelectField";
import { radiusTokens, sizeTokens } from "@/theme";
import {
  formatDatePickerDisplay,
  fromDateInputValue,
  fromDateTimeInputValue,
  fromTimeInputValue,
  toDateInputValue,
  toDateTimeInputValue,
  toTimeInputValue,
} from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export type DatePickerMode = "date" | "time" | "datetime";

export interface FormDatePickerFieldProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  mode?: DatePickerMode;
  placeholder?: string;
  required?: boolean;
  staticLabel?: boolean;
  hideLabel?: boolean;
  size?: "small" | "medium";
  onValueChange?: (value: string) => void;
}

export interface FormTileDateFieldProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  mode?: DatePickerMode;
  tone?: TileSelectTone;
  disabled?: boolean;
  max?: string;
  onValueChange?: (value: string) => void;
}
// #endregion

// #region MAIN RENDER
const toNativeValue = (
  iso: string | undefined,
  mode: DatePickerMode,
): string => {
  if (mode === "time") return toTimeInputValue(iso);
  if (mode === "datetime") return toDateTimeInputValue(iso);
  return toDateInputValue(iso);
};

const fromNativeValue = (
  raw: string,
  mode: DatePickerMode,
  currentIso?: string,
): string => {
  if (mode === "time") return fromTimeInputValue(raw, currentIso);
  if (mode === "datetime") return fromDateTimeInputValue(raw);
  return fromDateInputValue(raw, currentIso);
};

const openNativePicker = (input: HTMLInputElement) => {
  try {
    input.showPicker?.();
  } catch {
    return;
  }
};

const TILE_LABEL_COLOR_MAP = {
  neutral: "text.secondary",
  white: "text.secondary",
  blue: "category.operasional.text",
  amber: "category.pendidikan.text",
} as const;

export const FormDatePickerField = <T extends FieldValues>({
  name,
  label,
  mode = "date",
  placeholder,
  required = false,
  staticLabel = true,
  hideLabel = false,
  size = "medium",
  onValueChange,
}: FormDatePickerFieldProps<T>) => {
  const { control } = useFormContext<T>();
  const nativeType = mode === "datetime" ? "datetime-local" : mode;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const currentIso =
          typeof field.value === "string" ? field.value : undefined;
        const displayText = formatDatePickerDisplay(currentIso, mode);
        const nativeValue = toNativeValue(currentIso, mode);
        const hasError = Boolean(fieldState.error);

        const pickerBox = (
          <Box
            sx={[
              styles.fieldBox,
              size === "small" ? styles.fieldSmall : styles.fieldMedium,
              hasError ? styles.fieldError : null,
            ]}
          >
            <Typography
              variant="body1Semibold"
              color={displayText ? "text.primary" : "text.disabled"}
              sx={styles.valueText}
            >
              {displayText || placeholder || "Pilih tanggal"}
            </Typography>
            <Box sx={styles.iconMuted}>
              {mode === "time" ? <Clock size={16} /> : <Calendar size={16} />}
            </Box>
            <Box
              component="input"
              type={nativeType}
              aria-label={label}
              value={nativeValue}
              onBlur={field.onBlur}
              onClick={(event) => openNativePicker(event.currentTarget)}
              onChange={(event) => {
                const nextIso = fromNativeValue(
                  event.target.value,
                  mode,
                  currentIso,
                );
                field.onChange(nextIso);
                onValueChange?.(nextIso);
              }}
              sx={styles.nativeInput}
            />
          </Box>
        );

        return (
          <Box sx={styles.fieldGroup}>
            {staticLabel && !hideLabel && (
              <Typography variant="labelMedium" color="text.secondary">
                {label}
                {required ? " *" : ""}
              </Typography>
            )}
            {pickerBox}
            {fieldState.error?.message && (
              <Typography variant="caption" color="error.main">
                {fieldState.error.message}
              </Typography>
            )}
          </Box>
        );
      }}
    />
  );
};

export const FormTileDateField = <T extends FieldValues>({
  name,
  label,
  mode = "datetime",
  tone = "neutral",
  disabled = false,
  max,
  onValueChange,
}: FormTileDateFieldProps<T>) => {
  const { control } = useFormContext<T>();
  const nativeType = mode === "datetime" ? "datetime-local" : mode;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const currentIso =
          typeof field.value === "string" ? field.value : undefined;
        const displayText = formatDatePickerDisplay(currentIso, mode);
        const nativeValue = toNativeValue(currentIso, mode);
        const nativeMax = max ? toNativeValue(max, mode) : undefined;

        return (
          <Box
            sx={[
              styles.tile,
              styles[tone],
              disabled ? styles.disabledTile : null,
              fieldState.error ? styles.errorTile : null,
            ]}
          >
            <Typography variant="caption" color={TILE_LABEL_COLOR_MAP[tone]}>
              {label}
            </Typography>
            <Box sx={styles.tileValueRow}>
              <Typography
                variant="body2Semibold"
                color={
                  tone === "blue"
                    ? "category.operasional.text"
                    : tone === "amber"
                      ? "category.pendidikan.text"
                      : "text.primary"
                }
                sx={styles.valueText}
              >
                {displayText || "Pilih tanggal"}
              </Typography>
              <Box sx={styles.tileIcon}>
                {mode === "time" ? <Clock size={14} /> : <Calendar size={14} />}
              </Box>
            </Box>
            {!disabled && (
              <Box
                component="input"
                type={nativeType}
                aria-label={label}
                value={nativeValue}
                max={nativeMax}
                onBlur={field.onBlur}
                onClick={(event) => openNativePicker(event.currentTarget)}
                onChange={(event) => {
                  const nextIso = fromNativeValue(
                    event.target.value,
                    mode,
                    currentIso,
                  );
                  field.onChange(nextIso);
                  onValueChange?.(nextIso);
                }}
                sx={styles.nativeInput}
              />
            )}
            {fieldState.error?.message && (
              <Typography variant="caption" color="error.main">
                {fieldState.error.message}
              </Typography>
            )}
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
  fieldBox: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    transition: "border-color 150ms ease, background-color 150ms ease",
    "&:hover": {
      borderColor: "grey.300",
    },
    "&:focus-within": {
      bgcolor: "background.paper",
      borderColor: "brand.pink",
      borderWidth: 1.5,
    },
  },
  fieldMedium: {
    height: sizeTokens.touchTargetMin,
    px: 3,
  },
  fieldSmall: {
    height: sizeTokens.controlHeightMedium,
    px: 2.5,
  },
  fieldError: {
    borderColor: "error.main",
  },
  valueText: {
    flex: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  iconMuted: {
    display: "flex",
    alignItems: "center",
    color: "text.secondary",
    flexShrink: 0,
  },
  nativeInput: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    opacity: 0,
    cursor: "pointer",
    fontSize: "16px",
    border: 0,
    margin: 0,
    padding: 0,
  },
  tile: {
    position: "relative",
    px: 3,
    py: 2,
    borderRadius: `${radiusTokens.sm}px`,
    border: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    transition: "border-color 150ms ease",
    "&:focus-within": {
      borderColor: "brand.pink",
    },
  },
  neutral: {
    bgcolor: "grey.50",
    borderColor: "divider",
  },
  white: {
    bgcolor: "background.paper",
    borderColor: "divider",
  },
  blue: {
    bgcolor: "category.operasional.bg",
    borderColor: "category.operasional.border",
  },
  amber: {
    bgcolor: "category.pendidikan.bg",
    borderColor: "category.pendidikan.border",
  },
  disabledTile: {
    opacity: 0.6,
  },
  errorTile: {
    borderColor: "error.main",
  },
  tileValueRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  tileIcon: {
    display: "flex",
    alignItems: "center",
    color: "text.secondary",
    flexShrink: 0,
  },
});
// #endregion
