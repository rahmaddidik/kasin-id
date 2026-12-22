"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { styled } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import {
  AmountDisplay,
  type AmountDisplayProps,
} from "@/components/atoms/AmountDisplay";
import { radiusTokens } from "@/theme";
// #endregion

// #region INTERFACE
export interface SummaryMetricProps {
  label: string;
  value: number | string;
  masked?: boolean;
  tone?: "neutral" | "success" | "error";
  valueVariant?: AmountDisplayProps["variant"];
}
// #endregion

// #region MAIN RENDER
export const SummaryMetric = ({
  label,
  value,
  masked,
  tone = "neutral",
  valueVariant = "subtitle2",
}: SummaryMetricProps) => {
  const valueColor = tone === "neutral" ? "text.primary" : `${tone}.main`;

  return (
    <MetricBox tone={tone}>
      <Typography
        variant="caption"
        color={tone === "neutral" ? "text.secondary" : valueColor}
      >
        {label}
      </Typography>
      {typeof value === "number" ? (
        <AmountDisplay
          amount={value}
          variant={valueVariant}
          color={valueColor}
          masked={masked}
        />
      ) : (
        <Typography variant={valueVariant} color={valueColor}>
          {value}
        </Typography>
      )}
    </MetricBox>
  );
};
// #endregion

// #region STYLES
const MetricBox = styled(Box, {
  shouldForwardProp: (prop) =>
    prop !== "tone" &&
    prop !== "ownerState" &&
    prop !== "theme" &&
    prop !== "as" &&
    prop !== "sx",
})<{ tone: NonNullable<SummaryMetricProps["tone"]> }>(({ theme, tone }) => {
  const tonePalette = {
    neutral: {
      backgroundColor: theme.palette.grey[50],
      borderColor: theme.palette.divider,
    },
    success: {
      backgroundColor: theme.palette.category.saving.bg,
      borderColor: theme.palette.category.saving.border,
    },
    error: {
      backgroundColor: theme.palette.error.light,
      borderColor: theme.palette.category.cicilan.border,
    },
  };

  return {
    ...tonePalette[tone],
    borderWidth: 1,
    borderStyle: "solid",
    borderRadius: radiusTokens.md,
    padding: theme.spacing(2.5),
    display: "flex",
    flexDirection: "column",
    gap: theme.spacing(0.5),
    minWidth: 0,
    overflowWrap: "anywhere",
  };
});
// #endregion
