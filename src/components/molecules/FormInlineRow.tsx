"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import { Calendar, ChevronDown, Pencil } from "lucide-react";
import { useRef } from "react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import type { DatePickerMode } from "@/components/molecules/FormDatePickerField";
import type { FormSelectOption } from "@/components/molecules/FormSelectField";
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
export interface FormInlineTextRowProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  placeholder?: string;
  showEditIcon?: boolean;
  multiline?: boolean;
  maxRows?: number;
}

export interface FormInlineSelectRowProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  options: readonly FormSelectOption[];
  valueColor?: "text.primary" | "primary.main" | "success.main" | "info.main";
}

export interface FormInlineDateRowProps<T extends FieldValues> {
  name: Path<T>;
  label: string;
  mode?: DatePickerMode;
  valueColor?: "text.primary" | "primary.main" | "success.main" | "info.main";
  placeholder?: string;
  onValueChange?: (value: string) => void;
}

interface InlineChevronProps {
  className?: string;
}
// #endregion

// #region MAIN RENDER
const InlineChevron = ({ className }: InlineChevronProps) => (
  <ChevronDown className={className} size={14} />
);

export const FormInlineTextRow = <T extends FieldValues>({
  name,
  label,
  placeholder,
  showEditIcon = true,
  multiline = false,
  maxRows = 3,
}: FormInlineTextRowProps<T>) => {
  const { control } = useFormContext<T>();
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Box sx={styles.wrapper}>
          <Box
            onClick={() => inputRef.current?.focus()}
            sx={multiline ? styles.rowClickableMultiline : styles.rowClickable}
          >
            <Typography
              variant="caption"
              color="text.secondary"
              sx={[styles.label, multiline ? styles.multilineTopPad : null]}
            >
              {label}
            </Typography>
            <Box sx={styles.rightControl}>
              <InputBase
                inputRef={inputRef}
                fullWidth
                multiline={multiline}
                maxRows={multiline ? maxRows : undefined}
                value={field.value ?? ""}
                placeholder={placeholder}
                onChange={(event) => field.onChange(event.target.value)}
                onBlur={field.onBlur}
                sx={styles.textInput}
              />
              {showEditIcon && (
                <Box
                  sx={[
                    styles.iconMuted,
                    multiline ? styles.multilineTopPad : null,
                  ]}
                >
                  <Pencil size={13} />
                </Box>
              )}
            </Box>
          </Box>
          {fieldState.error?.message && (
            <Typography variant="caption" color="error.main">
              {fieldState.error.message}
            </Typography>
          )}
        </Box>
      )}
    />
  );
};

export const FormInlineSelectRow = <T extends FieldValues>({
  name,
  label,
  options,
  valueColor = "primary.main",
}: FormInlineSelectRowProps<T>) => {
  const { control } = useFormContext<T>();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Box sx={styles.wrapper}>
          <Box sx={styles.row}>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={styles.label}
            >
              {label}
            </Typography>
            <Select
              variant="standard"
              disableUnderline
              value={field.value ?? ""}
              onChange={(event) => field.onChange(event.target.value)}
              IconComponent={InlineChevron}
              sx={[styles.select, { color: valueColor }]}
            >
              {options.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </Box>
          {fieldState.error?.message && (
            <Typography variant="caption" color="error.main">
              {fieldState.error.message}
            </Typography>
          )}
        </Box>
      )}
    />
  );
};

const toNativeInlineDate = (
  iso: string | undefined,
  mode: DatePickerMode,
): string => {
  if (mode === "time") return toTimeInputValue(iso);
  if (mode === "datetime") return toDateTimeInputValue(iso);
  return toDateInputValue(iso);
};

const fromNativeInlineDate = (
  raw: string,
  mode: DatePickerMode,
  currentIso?: string,
): string => {
  if (mode === "time") return fromTimeInputValue(raw, currentIso);
  if (mode === "datetime") return fromDateTimeInputValue(raw);
  return fromDateInputValue(raw, currentIso);
};

export const FormInlineDateRow = <T extends FieldValues>({
  name,
  label,
  mode = "date",
  valueColor = "primary.main",
  placeholder = "Pilih tanggal",
  onValueChange,
}: FormInlineDateRowProps<T>) => {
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
        const nativeValue = toNativeInlineDate(currentIso, mode);

        return (
          <Box sx={styles.wrapper}>
            <Box sx={styles.dateRow}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={styles.label}
              >
                {label}
              </Typography>
              <Box sx={styles.dateControl}>
                <Typography
                  variant="body2Semibold"
                  color={displayText ? valueColor : "text.disabled"}
                >
                  {displayText || placeholder}
                </Typography>
                <Box sx={[styles.iconMuted, { color: valueColor }]}>
                  <Calendar size={14} />
                </Box>
              </Box>
              <Box
                component="input"
                type={nativeType}
                aria-label={label}
                value={nativeValue}
                onBlur={field.onBlur}
                onClick={(event) => {
                  try {
                    event.currentTarget.showPicker?.();
                  } catch {
                    return;
                  }
                }}
                onChange={(event) => {
                  const nextIso = fromNativeInlineDate(
                    event.target.value,
                    mode,
                    currentIso,
                  );
                  field.onChange(nextIso);
                  onValueChange?.(nextIso);
                }}
                sx={styles.nativeDateInput}
              />
            </Box>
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
  wrapper: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  row: {
    minHeight: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  rowClickable: {
    minHeight: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    cursor: "text",
  },
  rowClickableMultiline: {
    minHeight: 32,
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 2,
    cursor: "text",
  },
  multilineTopPad: {
    pt: 0.75,
  },
  dateRow: {
    position: "relative",
    minHeight: 32,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  dateControl: {
    display: "flex",
    alignItems: "center",
    gap: 0.75,
  },
  nativeDateInput: {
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
  label: {
    flexShrink: 0,
  },
  rightControl: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 1,
  },
  iconMuted: {
    display: "flex",
    alignItems: "center",
    color: "text.secondary",
    flexShrink: 0,
  },
  textInput: {
    flex: 1,
    minWidth: 0,
    typography: "body1Semibold",
    color: "text.primary",
    "& input, & textarea": {
      p: 0,
      textAlign: "right",
    },
    "& input::placeholder, & textarea::placeholder": {
      color: "text.disabled",
      typography: "body1",
      opacity: 1,
    },
  },
  select: {
    typography: "body2Semibold",
    "& .MuiSelect-select": {
      padding: 0,
      paddingRight: "20px !important",
      minHeight: "unset",
      backgroundColor: "transparent !important",
      textAlign: "right",
    },
    "& .MuiSelect-icon": {
      right: 0,
      color: "inherit",
    },
  },
});
// #endregion
