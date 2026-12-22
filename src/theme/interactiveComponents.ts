import type { AppComponents } from "./components";
import {
  elevationTokens,
  gradientTokens,
  radiusTokens,
  sizeTokens,
} from "./tokens";

declare module "@mui/material/Button" {
  interface ButtonPropsVariantOverrides {
    compact: true;
    inline: true;
    actionCard: true;
    content: true;
    pillAction: true;
    aiProcessing: true;
  }
}

declare module "@mui/material/Tabs" {
  interface TabsPropsVariantOverrides {
    segmented: true;
    transactionType: true;
  }
}

declare module "@mui/material/Fab" {
  interface FabPropsVariantOverrides {
    recording: true;
    ai: true;
  }
}

export const interactiveButtonVariants: NonNullable<
  NonNullable<AppComponents["MuiButton"]>["variants"]
> = [
  {
    props: { variant: "aiProcessing" },
    style: ({ theme }) => ({
      "&.MuiButton-loading.Mui-disabled": {
        background: gradientTokens.fluidProgress,
        backgroundSize: "200% 100%",
        color: theme.palette.primary.contrastText,
        boxShadow: elevationTokens.aiGlow,
        animation: "kasinAiProcessing 2.4s ease-in-out infinite",
      },
      "& .MuiButton-loadingIndicator": {
        color: "inherit",
      },
      "& .MuiButton-loadingIndicator > *": {
        animation: "kasinAiSparkles 1.8s ease-in-out infinite",
      },
      "@keyframes kasinAiProcessing": {
        "0%, 100%": { backgroundPosition: "0% 50%" },
        "50%": { backgroundPosition: "100% 50%" },
      },
      "@keyframes kasinAiSparkles": {
        "0%, 100%": { transform: "scale(0.85) rotate(-10deg)", opacity: 0.8 },
        "50%": { transform: "scale(1.1) rotate(10deg)", opacity: 1 },
      },
      "@media (prefers-reduced-motion: reduce)": {
        "&.MuiButton-loading.Mui-disabled, & .MuiButton-loadingIndicator > *": {
          animation: "none",
        },
      },
    }),
  },
  {
    props: { variant: "compact" },
    style: ({ theme }) => ({
      ...theme.typography.labelSemibold,
      color: theme.palette.primary.main,
      height: sizeTokens.controlHeightSmall,
      padding: theme.spacing(0, 1.5),
      borderRadius: radiusTokens.sm,
    }),
  },
  {
    props: { variant: "inline" },
    style: ({ theme }) => ({
      ...theme.typography.labelSemibold,
      color: theme.palette.primary.main,
      height: "auto",
      padding: theme.spacing(0, 0.5),
      flexShrink: 0,
      textAlign: "left",
      whiteSpace: "normal",
    }),
  },
  {
    props: { variant: "inline", size: "small" },
    style: ({ theme }) => ({
      ...theme.typography.caption,
      padding: 0,
    }),
  },
  {
    props: { variant: "pillAction" },
    style: ({ theme }) => ({
      ...theme.typography.labelSemibold,
      height: sizeTokens.controlHeightSmall,
      padding: theme.spacing(0, 2.5),
      borderRadius: radiusTokens.pill,
      backgroundColor: theme.palette.brand.pinkWash,
      border: `1px solid ${theme.palette.brand.babyPink}`,
      color: theme.palette.primary.dark,
      gap: theme.spacing(0.5),
    }),
  },
  {
    props: { variant: "actionCard" },
    style: ({ theme }) => ({
      ...theme.typography.labelMedium,
      height: "auto",
      padding: theme.spacing(2),
      border: `1px solid ${theme.palette.divider}`,
      backgroundColor: theme.palette.background.paper,
      color: theme.palette.primary.main,
      gap: theme.spacing(1.5),
      textAlign: "left",
      whiteSpace: "normal",
      "&[aria-pressed='false']": {
        color: theme.palette.text.secondary,
      },
      "&[aria-pressed='true']": {
        borderColor: theme.palette.primary.main,
        backgroundColor: theme.palette.brand.pinkWash,
      },
      "&:hover": {
        backgroundColor: theme.palette.grey[50],
      },
      "&[aria-pressed='true']:hover": {
        backgroundColor: theme.palette.brand.pinkWash,
      },
    }),
  },
  {
    props: { variant: "actionCard", fullWidth: true },
    style: ({ theme }) => ({
      justifyContent: "space-between",
      backgroundColor: theme.palette.grey[50],
      "&[aria-pressed='true']": {
        borderColor: theme.palette.brand.babyPink,
      },
    }),
  },
  {
    props: { variant: "content" },
    style: ({ theme }) => ({
      height: "auto",
      minHeight: sizeTokens.controlHeightMedium,
      padding: theme.spacing(0, 1.5, 0, 0),
      color: theme.palette.text.primary,
      textAlign: "left",
      whiteSpace: "normal",
    }),
  },
  {
    props: { variant: "content", fullWidth: true },
    style: ({ theme }) => ({
      padding: theme.spacing(3),
      gap: theme.spacing(2.5),
      justifyContent: "flex-start",
    }),
  },
];

export const interactiveTabsVariants: NonNullable<
  NonNullable<AppComponents["MuiTabs"]>["variants"]
> = [
  {
    props: { variant: "segmented" },
    style: ({ theme }) => ({
      borderRadius: radiusTokens.pill,
      width: "100%",
      "& .MuiTabs-list": { gap: theme.spacing(1), padding: theme.spacing(1) },
      "& .MuiTab-root": {
        flex: 1,
        maxWidth: "none",
        minWidth: 0,
        opacity: 1,
        padding: theme.spacing(0, 1),
        borderRadius: radiusTokens.pill,
      },
      "& .MuiTab-root.Mui-disabled": {
        opacity: 0.5,
      },
      "& .MuiTab-root.Mui-selected": {
        backgroundColor: theme.palette.background.paper,
        color: theme.palette.primary.main,
      },
    }),
  },
  {
    props: { variant: "transactionType" },
    style: ({ theme }) => ({
      border: `1px solid ${theme.palette.divider}`,
      backgroundColor: theme.palette.background.paper,
      width: "100%",
      "& .MuiTab-root": {
        ...theme.typography.labelSemibold,
        flex: 1,
        maxWidth: "none",
        minWidth: 0,
        opacity: 1,
        padding: theme.spacing(0, 1),
      },
      "& .MuiTab-root.Mui-disabled": {
        opacity: 0.5,
      },
      "& .MuiTab-root.Mui-selected": {
        backgroundColor: theme.palette.brand.pinkWash,
        color: theme.palette.primary.main,
        boxShadow: "none",
      },
      '& .MuiTab-root.Mui-selected[data-tone="income"]': {
        backgroundColor: theme.palette.success.light,
        color: theme.palette.success.main,
      },
      '& .MuiTab-root.Mui-selected[data-tone="transfer"]': {
        backgroundColor: theme.palette.info.light,
        color: theme.palette.info.main,
      },
    }),
  },
];

export const interactiveComponents: AppComponents = {
  MuiListItemButton: {
    defaultProps: { disableGutters: true },
    styleOverrides: {
      root: ({ theme }) => ({
        width: "100%",
        minHeight: sizeTokens.touchTargetMin,
        padding: theme.spacing(1.5, 1),
        borderRadius: radiusTokens.md,
        gap: theme.spacing(2.5),
        color: theme.palette.text.primary,
        "&:hover": { backgroundColor: theme.palette.grey[50] },
        '&[data-variant="outlined"]': {
          padding: theme.spacing(2.5),
          borderRadius: radiusTokens.lg,
          border: `1px solid ${theme.palette.divider}`,
        },
        '&[data-tone="info"].Mui-selected, &[data-tone="info"].Mui-selected:hover':
          {
            borderColor: theme.palette.info.main,
            backgroundColor: theme.palette.info.light,
          },
        '&[data-tone="success"].Mui-selected, &[data-tone="success"].Mui-selected:hover':
          {
            borderColor: theme.palette.success.main,
            backgroundColor: theme.palette.success.light,
          },
      }),
    },
  },
  MuiBottomNavigation: {
    defaultProps: { showLabels: true },
    styleOverrides: {
      root: ({ theme }) => ({
        flex: 1,
        height: sizeTokens.bottomNavHeight,
        borderRadius: radiusTokens.full,
        border: `1px solid ${theme.palette.divider}`,
        boxShadow: elevationTokens.level2,
        padding: theme.spacing(1),
        alignItems: "center",
        gap: theme.spacing(0.5),
      }),
    },
  },
  MuiBottomNavigationAction: {
    styleOverrides: {
      root: ({ theme }) => ({
        minWidth: 0,
        maxWidth: "none",
        height: "100%",
        minHeight: sizeTokens.touchTargetMin,
        padding: 0,
        borderRadius: radiusTokens.full,
        gap: theme.spacing(0.5),
        "&.Mui-selected": {
          backgroundColor: theme.palette.grey[100],
          color: theme.palette.text.primary,
        },
      }),
      label: ({ theme }) => ({
        ...theme.typography.caption,
        whiteSpace: "nowrap",
        "&.Mui-selected": theme.typography.labelSemibold,
      }),
    },
  },
  MuiFab: {
    variants: [
      {
        props: { variant: "recording" },
        style: ({ theme }) => ({
          width: sizeTokens.recordingSize,
          height: sizeTokens.recordingSize,
          flexShrink: 0,
          borderRadius: radiusTokens.pill,
          background: `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.brand.aiPurple})`,
          color: theme.palette.primary.contrastText,
          boxShadow: "none",
          "&:active": { boxShadow: "none" },
          "&[aria-pressed='true']": {
            width: sizeTokens.recordingActiveSize,
            height: sizeTokens.recordingActiveSize,
            background: `linear-gradient(135deg, ${theme.palette.error.main}, ${theme.palette.brand.aiPurple})`,
          },
        }),
      },
      {
        props: { variant: "ai" },
        style: ({ theme }) => ({
          width: sizeTokens.fabSize,
          height: sizeTokens.fabSize,
          flexShrink: 0,
          backgroundColor: theme.palette.brand.fabDark,
          color: theme.palette.primary.contrastText,
          boxShadow: elevationTokens.level2,
          "&:hover": { backgroundColor: theme.palette.grey[900] },
          "&:active": { boxShadow: elevationTokens.level2 },
        }),
      },
    ],
  },
};
