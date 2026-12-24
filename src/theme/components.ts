import type { Components, Theme } from "@mui/material/styles";
import {
  interactiveButtonVariants,
  interactiveComponents,
  interactiveTabsVariants,
} from "./interactiveComponents";
import {
  elevationTokens,
  googleButtonColors,
  radiusTokens,
  sizeTokens,
  surfaceColors,
} from "./tokens";
import { amountTypography } from "./typography";

declare module "@mui/material/Button" {
  interface ButtonPropsVariantOverrides {
    googleSignIn: true;
  }
}

declare module "@mui/material/Tabs" {
  interface TabsPropsVariantOverrides {
    pill: true;
    surface: true;
  }
}

export type AppComponents = Components<Omit<Theme, "components">>;

export const components: AppComponents = {
  ...interactiveComponents,
  MuiTypography: {
    defaultProps: {
      variantMapping: {
        display: "h1",
        heroMetric: "p",
        metric: "p",
        metricLg: "p",
        body1Semibold: "p",
        body2Medium: "p",
        body2Semibold: "p",
        labelMedium: "p",
        labelSemibold: "p",
      },
    },
    styleOverrides: {
      root: {
        '&[data-amount="true"]': amountTypography,
      },
    },
  },
  MuiCssBaseline: {
    styleOverrides: {
      "*, *::before, *::after": {
        boxSizing: "border-box",
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      },
      "*::-webkit-scrollbar": {
        display: "none",
        width: 0,
        height: 0,
        background: "transparent",
      },
      "html, body": {
        height: "100%",
        overflow: "hidden",
        overscrollBehavior: "none",
      },
      "input[type=number]::-webkit-outer-spin-button, input[type=number]::-webkit-inner-spin-button":
        {
          WebkitAppearance: "none",
          margin: 0,
        },
      "input[type=number]": {
        MozAppearance: "textfield",
      },
    },
  },
  MuiPaper: {
    defaultProps: { elevation: 0 },
    styleOverrides: {
      rounded: { borderRadius: radiusTokens.lg },
    },
  },
  MuiCard: {
    defaultProps: { elevation: 0 },
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: radiusTokens.lg,
        border: `1px solid ${theme.palette.divider}`,
        backgroundColor: theme.palette.background.paper,
      }),
    },
  },
  MuiButton: {
    defaultProps: { disableElevation: true },
    styleOverrides: {
      root: {
        borderRadius: radiusTokens.md,
        minWidth: "unset",
        whiteSpace: "nowrap",
      },
      sizeLarge: { height: sizeTokens.controlHeight },
      sizeMedium: { height: sizeTokens.controlHeightMedium },
      sizeSmall: { height: sizeTokens.controlHeightSmall },
    },
    variants: [
      ...interactiveButtonVariants,
      {
        props: { variant: "googleSignIn" },
        style: ({ theme }) => ({
          ...theme.typography.body2Semibold,
          borderRadius: radiusTokens.pill,
          border: `1px solid ${googleButtonColors.border}`,
          backgroundColor: theme.palette.background.paper,
          color: googleButtonColors.text,
          "&:hover": { backgroundColor: theme.palette.grey[50] },
          "&:focus-visible": {
            outline: `2px solid ${theme.palette.text.primary}`,
            outlineOffset: 2,
          },
          "& .MuiButton-startIcon": {
            marginLeft: 0,
            marginRight: theme.spacing(2.5),
          },
        }),
      },
      {
        props: { variant: "contained", color: "primary" },
        style: {
          boxShadow: elevationTokens.primaryGlow,
        },
      },
      {
        props: { variant: "outlined", color: "primary" },
        style: ({ theme }) => ({
          backgroundColor: theme.palette.brand.pinkWash,
          borderColor: theme.palette.brand.babyPink,
          color: theme.palette.primary.dark,
        }),
      },
    ],
  },
  MuiIconButton: {
    styleOverrides: {
      root: { borderRadius: radiusTokens.full },
      sizeMedium: {
        width: sizeTokens.controlHeightMedium,
        height: sizeTokens.controlHeightMedium,
      },
      sizeSmall: {
        width: sizeTokens.controlHeightSmall,
        height: sizeTokens.controlHeightSmall,
      },
    },
  },
  MuiTextField: {
    defaultProps: { size: "medium", variant: "outlined", fullWidth: true },
  },
  MuiInputBase: {
    styleOverrides: {
      root: ({ theme }) => ({ ...theme.typography.body1 }),
    },
  },
  MuiOutlinedInput: {
    defaultProps: { notched: false },
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: radiusTokens.md,
        backgroundColor: theme.palette.grey[50],
        transition: "border-color 150ms ease, background-color 150ms ease",
        "& .MuiOutlinedInput-notchedOutline": {
          borderColor: theme.palette.divider,
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: theme.palette.grey[300],
        },
        "&.Mui-focused": {
          backgroundColor: theme.palette.background.paper,
          "& .MuiOutlinedInput-notchedOutline": {
            borderWidth: 1.5,
            borderColor: theme.palette.brand.pink,
          },
        },
        "&.Mui-error .MuiOutlinedInput-notchedOutline": {
          borderColor: theme.palette.error.main,
        },
        "&.Mui-disabled": {
          backgroundColor: theme.palette.action.disabledBackground,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: theme.palette.divider,
          },
        },
        "&.MuiInputBase-multiline": {
          padding: theme.spacing(2.5, 0),
        },
      }),
      input: ({ theme }) => ({
        ...theme.typography.body1,
        fontWeight: 600,
        lineHeight: "1.375rem",
        color: theme.palette.text.primary,
        "&:not(.MuiInputBase-inputMultiline)": {
          height: sizeTokens.touchTargetMin,
          padding: theme.spacing(0, 3),
        },
        "&.MuiInputBase-inputSizeSmall:not(.MuiInputBase-inputMultiline)": {
          height: sizeTokens.controlHeightMedium,
          padding: theme.spacing(0, 2.5),
        },
        "&.MuiInputBase-inputMultiline": {
          height: "auto",
          padding: theme.spacing(2.5, 3),
          fontWeight: 400,
        },
        "&::placeholder": {
          color: theme.palette.text.disabled,
          fontWeight: 400,
          opacity: 1,
        },
        "&.Mui-disabled": {
          color: theme.palette.text.secondary,
          WebkitTextFillColor: theme.palette.text.secondary,
        },
      }),
      adornedStart: ({ theme }) => ({
        paddingLeft: theme.spacing(3),
        "& .MuiOutlinedInput-input": {
          paddingLeft: 0,
        },
      }),
      adornedEnd: ({ theme }) => ({
        paddingRight: theme.spacing(3),
      }),
    },
  },
  MuiInputAdornment: {
    styleOverrides: {
      root: ({ theme }) => ({
        color: theme.palette.text.secondary,
      }),
      positionStart: ({ theme }) => ({
        marginRight: theme.spacing(1.5),
      }),
    },
  },
  MuiInputLabel: {
    defaultProps: { shrink: true },
  },
  MuiFormLabel: {
    styleOverrides: {
      root: ({ theme }) => ({
        ...theme.typography.labelMedium,
        color: theme.palette.text.secondary,
        "&.Mui-focused, &.Mui-error": { color: theme.palette.text.secondary },
      }),
      asterisk: ({ theme }) => ({
        color: theme.palette.primary.main,
      }),
    },
  },
  MuiFormHelperText: {
    styleOverrides: {
      root: ({ theme }) => ({
        ...theme.typography.caption,
        marginInline: 0,
        marginTop: 2,
        "&.Mui-disabled": {
          color: theme.palette.text.secondary,
        },
      }),
    },
  },
  MuiSelect: {
    styleOverrides: {
      select: ({ theme }) => ({
        display: "flex",
        alignItems: "center",
        ...theme.typography.body1,
        fontWeight: 600,
        lineHeight: "1.375rem",
        minHeight: "unset",
        "&.MuiOutlinedInput-input": {
          height: sizeTokens.touchTargetMin,
          paddingBlock: 0,
          paddingLeft: theme.spacing(3),
          paddingRight: theme.spacing(8),
        },
        "&.MuiInputBase-inputSizeSmall.MuiOutlinedInput-input": {
          height: sizeTokens.controlHeightMedium,
          paddingLeft: theme.spacing(2.5),
          paddingRight: theme.spacing(7),
        },
        "&.Mui-disabled": {
          color: theme.palette.text.secondary,
          WebkitTextFillColor: theme.palette.text.secondary,
        },
      }),
      icon: ({ theme }) => ({
        color: theme.palette.grey[500],
        right: 10,
      }),
    },
  },
  MuiNativeSelect: {
    styleOverrides: {
      select: ({ theme }) => ({
        ...theme.typography.body1,
        fontWeight: 600,
        lineHeight: "1.375rem",
        minHeight: "unset",
        "&.MuiOutlinedInput-input": {
          height: sizeTokens.touchTargetMin,
          paddingBlock: 0,
          paddingLeft: theme.spacing(3),
          paddingRight: theme.spacing(8),
        },
        "&.MuiInputBase-inputSizeSmall.MuiOutlinedInput-input": {
          height: sizeTokens.controlHeightMedium,
          paddingLeft: theme.spacing(2.5),
          paddingRight: theme.spacing(7),
        },
        "&.Mui-disabled": {
          color: theme.palette.text.secondary,
          WebkitTextFillColor: theme.palette.text.secondary,
        },
      }),
      icon: ({ theme }) => ({
        color: theme.palette.grey[500],
        right: 10,
      }),
    },
  },
  MuiMenuItem: {
    styleOverrides: {
      root: ({ theme }) => ({
        ...theme.typography.body1,
        borderRadius: radiusTokens.sm,
      }),
    },
  },
  MuiChip: {
    styleOverrides: {
      root: ({ theme }) => ({
        borderRadius: radiusTokens.pill,
        flexShrink: 0,
        "& .MuiChip-icon": {
          color: "inherit",
        },
        "&.MuiChip-sizeMedium": {
          height: sizeTokens.controlHeightSmall,
          "& .MuiChip-label": {
            ...theme.typography.labelSemibold,
            paddingLeft: theme.spacing(3),
            paddingRight: theme.spacing(3),
          },
          "& .MuiChip-icon": {
            marginLeft: theme.spacing(2.5),
            marginRight: theme.spacing(-1.5),
          },
        },
        "&.MuiChip-sizeSmall": {
          height: sizeTokens.accountBadgeHeight,
          "& .MuiChip-label": {
            ...theme.typography.caption,
            fontWeight: 600,
            paddingLeft: theme.spacing(2.5),
            paddingRight: theme.spacing(2.5),
          },
          "& .MuiChip-icon": {
            fontSize: sizeTokens.iconSizeSmall,
            marginLeft: theme.spacing(2),
            marginRight: theme.spacing(-1.25),
          },
        },
      }),
      outlined: ({ theme }) => ({
        borderColor: theme.palette.divider,
        backgroundColor: theme.palette.background.paper,
      }),
    },
  },
  MuiSwitch: {
    styleOverrides: {
      root: {
        width: 44,
        height: 24,
        padding: 0,
      },
      switchBase: {
        padding: 2,
        "&.Mui-checked": {
          transform: "translateX(20px)",
          color: surfaceColors.default,
          "& + .MuiSwitch-track": {
            opacity: 1,
          },
        },
      },
      thumb: {
        width: 20,
        height: 20,
      },
      track: ({ theme }) => ({
        borderRadius: radiusTokens.pill,
        backgroundColor: theme.palette.grey[300],
        opacity: 1,
      }),
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: { borderRadius: radiusTokens.xl },
    },
  },
  MuiDrawer: {
    variants: [
      {
        props: { anchor: "bottom" },
        style: {
          "& .MuiDrawer-paper": {
            borderTopLeftRadius: radiusTokens.xl,
            borderTopRightRadius: radiusTokens.xl,
            boxShadow: elevationTokens.level4,
          },
        },
      },
    ],
  },
  MuiCircularProgress: {
    defaultProps: { thickness: 4 },
  },
  MuiSkeleton: {
    defaultProps: {
      animation: "wave",
    },
    styleOverrides: {
      root: ({ theme }) => ({
        backgroundColor: theme.palette.grey[200],
        "&::after": {
          background:
            "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.65), transparent)",
        },
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
          "&::after": {
            animation: "none",
          },
        },
      }),
      rounded: {
        borderRadius: radiusTokens.md,
      },
      rectangular: {
        borderRadius: radiusTokens.sm,
      },
    },
  },
  MuiAlert: {
    styleOverrides: {
      root: { borderRadius: radiusTokens.md },
    },
  },
  MuiTabs: {
    defaultProps: {
      variant: "pill",
      textColor: "inherit",
    },
    styleOverrides: {
      root: ({ theme }) => ({
        minHeight: "unset",
        backgroundColor: theme.palette.grey[100],
        borderRadius: radiusTokens.md,
      }),
      list: ({ theme }) => ({
        alignItems: "center",
        gap: theme.spacing(1),
        padding: theme.spacing(1),
      }),
      indicator: {
        display: "none",
      },
    },
    variants: [
      ...interactiveTabsVariants,
      {
        props: { variant: "pill" },
        style: {},
      },
      {
        props: { variant: "fullWidth" },
        style: {
          width: "100%",
        },
      },
      {
        props: { variant: "surface" },
        style: ({ theme }) => ({
          width: "100%",
          "& .MuiTab-root": {
            flex: 1,
            maxWidth: "none",
            minHeight: sizeTokens.avatarSize,
            "&.Mui-selected": {
              backgroundColor: theme.palette.background.paper,
              color: theme.palette.primary.dark,
              boxShadow: elevationTokens.tabActive,
            },
          },
        }),
      },
    ],
  },
  MuiTab: {
    styleOverrides: {
      root: ({ theme }) => ({
        ...theme.typography.labelMedium,
        minHeight: sizeTokens.controlHeightSmall,
        minWidth: "unset",
        padding: theme.spacing(0, 2.5),
        borderRadius: radiusTokens.sm,
        color: theme.palette.text.secondary,
        textTransform: "none",
        whiteSpace: "nowrap",
        transition:
          "background-color 150ms ease, color 150ms ease, box-shadow 150ms ease",
        "&.Mui-selected": {
          ...theme.typography.labelSemibold,
          backgroundColor: theme.palette.primary.main,
          color: theme.palette.primary.contrastText,
          boxShadow: elevationTokens.tabActive,
        },
        "&.Mui-disabled": {
          opacity: 0.5,
        },
      }),
      labelIcon: ({ theme }) => ({
        minHeight: sizeTokens.controlHeightSmall,
        padding: theme.spacing(0, 2.5),
      }),
    },
  },
};
