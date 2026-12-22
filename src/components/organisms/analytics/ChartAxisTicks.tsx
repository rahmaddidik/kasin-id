"use client";

// #region IMPORT
import type { Theme } from "@mui/material/styles";
import type { CSSProperties } from "react";
import { radiusTokens } from "@/theme";
import { formatCompactAxisTick } from "@/utils/chartFormatters";
// #endregion

// #region INTERFACE
export interface CustomAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string | number };
}
// #endregion

// #region MAIN RENDER
export const createXAxisTickRenderer =
  (theme: Theme, activeLabel?: string) =>
  ({ x = 0, y = 0, payload }: CustomAxisTickProps) => {
    const label = String(payload?.value ?? "");
    const isActive = Boolean(activeLabel) && label === activeLabel;
    return (
      <text
        x={Number(x)}
        y={Number(y) + 14}
        textAnchor="middle"
        fill={
          isActive ? theme.palette.primary.main : theme.palette.text.secondary
        }
        fontSize={12}
        fontWeight={isActive ? 700 : 500}
        fontFamily={theme.typography.fontFamily}
      >
        {label}
      </text>
    );
  };

export const createYAxisTickRenderer =
  (
    theme: Theme,
    { masked, hasNegative }: { masked: boolean; hasNegative: boolean },
  ) =>
  ({ x = 0, y = 0, payload }: CustomAxisTickProps) => {
    const numeric = Number(payload?.value ?? 0);
    const isZeroLabel = hasNegative && numeric === 0;
    return (
      <text
        x={Number(x) - 6}
        y={Number(y) + 4}
        textAnchor="end"
        fill={
          isZeroLabel
            ? theme.palette.text.primary
            : theme.palette.text.secondary
        }
        fontSize={12}
        fontWeight={isZeroLabel ? 600 : 400}
        fontFamily={theme.typography.fontFamily}
      >
        {masked ? "••" : formatCompactAxisTick(numeric, hasNegative)}
      </text>
    );
  };

export const getChartTooltipStyle = (theme: Theme): CSSProperties => ({
  borderRadius: radiusTokens.md,
  borderColor: theme.palette.divider,
  fontFamily: theme.typography.fontFamily,
  fontSize: theme.typography.labelMedium.fontSize,
});
// #endregion

// #region STYLES
// #endregion
