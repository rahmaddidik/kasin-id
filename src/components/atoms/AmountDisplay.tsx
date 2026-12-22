// #region IMPORT
import Typography, { type TypographyProps } from "@mui/material/Typography";
import { formatRupiah } from "@/utils/formatCurrency";
// #endregion

// #region INTERFACE
export interface AmountDisplayProps {
  amount: number;
  variant?: TypographyProps["variant"];
  color?: TypographyProps["color"];
  signed?: boolean;
  compact?: boolean;
  masked?: boolean;
  colorize?: boolean;
}
// #endregion

// #region MAIN RENDER
export const AmountDisplay = ({
  amount,
  variant = "metric",
  color: explicitColor,
  signed = false,
  compact = false,
  masked = false,
  colorize = false,
}: AmountDisplayProps) => {
  const computedColor = !colorize
    ? "textPrimary"
    : amount > 0
      ? "success"
      : amount < 0
        ? "error"
        : "textPrimary";

  return (
    <Typography
      variant={variant}
      color={explicitColor ?? computedColor}
      data-amount="true"
    >
      {formatRupiah(amount, { signed, compact, masked })}
    </Typography>
  );
};
// #endregion

// #region STYLES
// #endregion
