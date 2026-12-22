import type { TypographyVariantsOptions } from "@mui/material/styles";
import type { CSSProperties } from "react";
import { fontFamilyTokens } from "./tokens";

export interface CustomTypographyVariants {
  display: CSSProperties;
  heroMetric: CSSProperties;
  metric: CSSProperties;
  metricLg: CSSProperties;
  labelMedium: CSSProperties;
  labelSemibold: CSSProperties;
  body1Semibold: CSSProperties;
  body2Medium: CSSProperties;
  body2Semibold: CSSProperties;
}

declare module "@mui/material/styles" {
  interface TypographyVariants extends CustomTypographyVariants {}

  interface TypographyVariantsOptions
    extends Partial<CustomTypographyVariants> {}
}

declare module "@mui/material/Typography" {
  interface TypographyPropsVariantOverrides {
    display: true;
    heroMetric: true;
    metric: true;
    metricLg: true;
    labelMedium: true;
    labelSemibold: true;
    body1Semibold: true;
    body2Medium: true;
    body2Semibold: true;
  }
}

export const amountTypography = {
  letterSpacing: "-0.02em",
  fontVariantNumeric: "tabular-nums",
} as const satisfies CSSProperties;

export const typography: TypographyVariantsOptions = {
  fontFamily: fontFamilyTokens.sans,
  fontWeightRegular: 400,
  fontWeightMedium: 500,
  fontWeightBold: 700,
  display: {
    fontSize: "2.25rem",
    fontWeight: 700,
    lineHeight: "2.75rem",
    letterSpacing: "-0.02em",
    fontVariantNumeric: "tabular-nums",
  },
  heroMetric: {
    fontSize: "1.875rem",
    fontWeight: 700,
    lineHeight: "2.375rem",
    ...amountTypography,
  },
  metric: {
    fontSize: "1.375rem",
    fontWeight: 700,
    lineHeight: "1.75rem",
    ...amountTypography,
  },
  metricLg: {
    fontSize: "1.5rem",
    fontWeight: 700,
    lineHeight: "1.875rem",
    ...amountTypography,
  },
  h1: {
    fontSize: "1.875rem",
    fontWeight: 700,
    lineHeight: "2.375rem",
    letterSpacing: "-0.02em",
  },
  h2: {
    fontSize: "1.375rem",
    fontWeight: 700,
    lineHeight: "1.75rem",
    letterSpacing: "-0.01em",
  },
  h3: {
    fontSize: "1.1875rem",
    fontWeight: 700,
    lineHeight: "1.5rem",
    letterSpacing: "-0.01em",
  },
  h4: {
    fontSize: "1.0625rem",
    fontWeight: 600,
    lineHeight: "1.5rem",
    letterSpacing: 0,
  },
  h5: {
    fontSize: "1rem",
    fontWeight: 700,
    lineHeight: "1.375rem",
    letterSpacing: 0,
  },
  h6: {
    fontSize: "0.9375rem",
    fontWeight: 700,
    lineHeight: "1.3125rem",
    letterSpacing: 0,
  },
  subtitle1: {
    fontSize: "1.0625rem",
    fontWeight: 600,
    lineHeight: "1.5rem",
    letterSpacing: 0,
  },
  subtitle2: {
    fontSize: "0.9375rem",
    fontWeight: 600,
    lineHeight: "1.375rem",
    letterSpacing: 0,
  },
  body1: {
    fontSize: "1rem",
    fontWeight: 400,
    lineHeight: "1.5rem",
    letterSpacing: 0,
  },
  body1Semibold: {
    fontSize: "1rem",
    fontWeight: 600,
    lineHeight: "1.5rem",
    letterSpacing: 0,
  },
  body2: {
    fontSize: "0.875rem",
    fontWeight: 400,
    lineHeight: "1.25rem",
    letterSpacing: 0,
  },
  body2Medium: {
    fontSize: "0.875rem",
    fontWeight: 500,
    lineHeight: "1.25rem",
    letterSpacing: 0,
  },
  body2Semibold: {
    fontSize: "0.875rem",
    fontWeight: 600,
    lineHeight: "1.25rem",
    letterSpacing: 0,
  },
  caption: {
    fontSize: "0.75rem",
    fontWeight: 400,
    lineHeight: "1.0625rem",
    letterSpacing: 0,
  },
  labelMedium: {
    fontSize: "0.8125rem",
    fontWeight: 500,
    lineHeight: "1.125rem",
    letterSpacing: 0,
  },
  labelSemibold: {
    fontSize: "0.8125rem",
    fontWeight: 600,
    lineHeight: "1.125rem",
    letterSpacing: 0,
  },
  overline: {
    fontSize: "0.75rem",
    fontWeight: 700,
    lineHeight: "1rem",
    letterSpacing: "0.05em",
    textTransform: "uppercase",
  },
  button: {
    fontSize: "0.9375rem",
    fontWeight: 700,
    lineHeight: "1.375rem",
    letterSpacing: "0.01em",
    textTransform: "none",
  },
};
