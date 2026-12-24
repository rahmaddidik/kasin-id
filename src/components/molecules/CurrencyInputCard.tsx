"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import Typography from "@mui/material/Typography";
import { Pencil } from "lucide-react";
import { type ReactNode, useRef } from "react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import { radiusTokens } from "@/theme";
import { formatThousands, parseCurrencyDigits } from "@/utils/formatCurrency";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export type CurrencyCardTone =
  | "pinkOutline"
  | "greenOutline"
  | "blueOutline"
  | "neutral"
  | "pinkTint"
  | "errorTint";

export type CurrencyCardSize = "hero" | "metric";

export interface CurrencyInputCardProps {
  label: string;
  labelVariant?: "caption" | "overline";
  labelColor?:
    | "text.secondary"
    | "primary.dark"
    | "primary.main"
    | "error.main"
    | "success.main"
    | "info.main";
  rightSlot?: ReactNode;
  showEditIcon?: boolean;
  autoFocus?: boolean;
  suffixText?: string;
  tone?: CurrencyCardTone;
  size?: CurrencyCardSize;
  valueColor?: "text.primary" | "error.main" | "primary.main";
  value: number;
  onChange: (value: number) => void;
  error?: string;
  footer?: ReactNode;
}

export interface FormCurrencyCardProps<T extends FieldValues>
  extends Omit<CurrencyInputCardProps, "value" | "onChange" | "error"> {
  name: Path<T>;
}
// #endregion

// #region MAIN RENDER
export const CurrencyInputCard = ({
  label,
  labelVariant = "caption",
  labelColor = "text.secondary",
  rightSlot,
  showEditIcon = false,
  autoFocus = false,
  suffixText,
  tone = "pinkOutline",
  size = "hero",
  valueColor = "text.primary",
  value,
  onChange,
  error,
  footer,
}: CurrencyInputCardProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const formatted = value > 0 ? formatThousands(value) : "";

  return (
    <Box
      sx={[styles.baseCard, styles[tone], error ? styles.errorBorder : null]}
    >
      <Box onClick={() => inputRef.current?.focus()} sx={styles.clickableArea}>
        <Box sx={styles.headerRow}>
          <Box sx={styles.labelWithIcon}>
            <Typography variant={labelVariant} color={labelColor}>
              {label}
            </Typography>
            {rightSlot && showEditIcon && (
              <Box sx={styles.pencilWrap}>
                <Pencil size={13} />
              </Box>
            )}
          </Box>
          {rightSlot ??
            (showEditIcon ? (
              <Box sx={styles.pencilWrap}>
                <Pencil size={13} />
              </Box>
            ) : null)}
        </Box>

        <Box sx={styles.amountRow}>
          <Typography
            variant={size === "hero" ? "heroMetric" : "metricLg"}
            color={valueColor}
          >
            Rp
          </Typography>
          <InputBase
            inputRef={inputRef}
            autoFocus={autoFocus}
            fullWidth
            value={formatted}
            placeholder="0"
            onChange={(event) =>
              onChange(parseCurrencyDigits(event.target.value))
            }
            inputProps={{ inputMode: "numeric", "aria-label": label }}
            sx={[
              styles.amountInput,
              size === "hero" ? styles.heroInput : styles.metricInput,
              valueColor === "error.main"
                ? styles.errorText
                : valueColor === "primary.main"
                  ? styles.primaryBrandText
                  : styles.primaryText,
            ]}
          />
          {suffixText && (
            <Typography
              variant="body2Semibold"
              color={valueColor}
              sx={styles.suffixText}
            >
              {suffixText}
            </Typography>
          )}
        </Box>

        {error && (
          <Typography variant="caption" color="error.main">
            {error}
          </Typography>
        )}
      </Box>

      {footer}
    </Box>
  );
};

export const FormCurrencyCard = <T extends FieldValues>({
  name,
  ...props
}: FormCurrencyCardProps<T>) => {
  const { control } = useFormContext<T>();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <CurrencyInputCard
          {...props}
          value={Number(field.value ?? 0)}
          onChange={(nextValue) => field.onChange(nextValue)}
          error={fieldState.error?.message}
        />
      )}
    />
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  baseCard: {
    px: 4,
    py: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    transition: "border-color 150ms ease, background-color 150ms ease",
  },
  pinkOutline: {
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "background.paper",
    border: 1.5,
    borderColor: "brand.pink",
  },
  greenOutline: {
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "background.paper",
    border: 1.5,
    borderColor: "category.saving.bar",
  },
  blueOutline: {
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "background.paper",
    border: 1.5,
    borderColor: "category.operasional.bar",
  },
  neutral: {
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.50",
    border: 1,
    borderColor: "divider",
    "&:focus-within": {
      borderColor: "brand.pink",
      bgcolor: "background.paper",
    },
  },
  pinkTint: {
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "brand.pinkWash",
    border: 1.5,
    borderColor: "brand.babyPink",
    "&:focus-within": {
      borderColor: "brand.pink",
    },
  },
  errorTint: {
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "error.light",
    border: 1.5,
    borderColor: "category.cicilan.border",
    "&:focus-within": {
      borderColor: "error.main",
    },
  },
  errorBorder: {
    borderColor: "error.main",
  },
  clickableArea: {
    display: "flex",
    flexDirection: "column",
    gap: 1,
    cursor: "text",
  },
  headerRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  labelWithIcon: {
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
  pencilWrap: {
    display: "flex",
    alignItems: "center",
    color: "text.secondary",
  },
  amountRow: {
    display: "flex",
    alignItems: "baseline",
    gap: 1.5,
  },
  amountInput: {
    flex: 1,
    minWidth: 0,
    "& input": {
      p: 0,
      fontVariantNumeric: "tabular-nums",
    },
    "& input::placeholder": {
      color: "text.disabled",
      opacity: 1,
    },
  },
  heroInput: {
    typography: "heroMetric",
  },
  metricInput: {
    typography: "metricLg",
  },
  primaryText: {
    color: "text.primary",
  },
  primaryBrandText: {
    color: "primary.main",
  },
  errorText: {
    color: "error.main",
  },
  suffixText: {
    flexShrink: 0,
  },
});
// #endregion
