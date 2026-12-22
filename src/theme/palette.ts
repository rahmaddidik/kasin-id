import type { PaletteOptions } from "@mui/material/styles";
import {
  brandColors,
  categoryColors,
  neutralColors,
  stateColors,
  surfaceColors,
  textColors,
} from "./tokens";

export interface CategoryColorToken {
  text: string;
  textAlt?: string;
  bg: string;
  pillBg?: string;
  bar: string;
  border: string;
  track?: string;
}

export interface KasinCategoryPalette {
  operasional: CategoryColorToken;
  cicilan: CategoryColorToken;
  pendidikan: CategoryColorToken;
  saving: CategoryColorToken;
}

export interface KasinBrandAccents {
  pink: string;
  babyPink: string;
  pinkWash: string;
  pinkSoft: string;
  pinkTint: string;
  aiPurple: string;
  aiBg: string;
  aiBorder: string;
  aiText: string;
  fabDark: string;
}

declare module "@mui/material/styles" {
  interface Palette {
    neutral: Palette["primary"];
    category: KasinCategoryPalette;
    brand: KasinBrandAccents;
  }

  interface PaletteOptions {
    neutral?: PaletteOptions["primary"];
    category?: KasinCategoryPalette;
    brand?: KasinBrandAccents;
  }
}

declare module "@mui/material/Button" {
  interface ButtonPropsColorOverrides {
    neutral: true;
  }
}

declare module "@mui/material/IconButton" {
  interface IconButtonPropsColorOverrides {
    neutral: true;
  }
}

export const palette: PaletteOptions = {
  mode: "light",
  primary: {
    main: brandColors.primaryMain,
    dark: brandColors.primaryDark,
    light: brandColors.pinkWash,
    contrastText: surfaceColors.default,
  },
  secondary: {
    main: brandColors.secondaryMain,
    dark: brandColors.secondaryDark,
    light: brandColors.secondaryLight,
    contrastText: surfaceColors.default,
  },
  neutral: {
    main: neutralColors[600],
    dark: neutralColors[900],
    light: neutralColors[300],
    contrastText: surfaceColors.default,
  },
  success: {
    main: stateColors.success,
    light: stateColors.successBg,
    dark: stateColors.successAlt,
    contrastText: surfaceColors.default,
  },
  warning: {
    main: stateColors.warning,
    light: stateColors.warningBg,
    contrastText: neutralColors[900],
  },
  info: {
    main: stateColors.info,
    light: stateColors.infoBg,
    contrastText: surfaceColors.default,
  },
  error: {
    main: stateColors.error,
    light: stateColors.errorBg,
    contrastText: surfaceColors.default,
  },
  grey: neutralColors,
  text: {
    primary: textColors.main,
    secondary: textColors.secondary,
    disabled: neutralColors[400],
  },
  divider: neutralColors[200],
  background: {
    default: surfaceColors.background,
    paper: surfaceColors.default,
  },
  action: {
    active: neutralColors[600],
    hover: neutralColors[100],
    selected: brandColors.pinkSoft,
    disabled: neutralColors[400],
    disabledBackground: neutralColors[100],
  },
  category: categoryColors,
  brand: {
    pink: brandColors.primaryPink,
    babyPink: brandColors.babyPink,
    pinkWash: brandColors.pinkWash,
    pinkSoft: brandColors.pinkSoft,
    pinkTint: brandColors.pinkTint,
    aiPurple: brandColors.secondaryMain,
    aiBg: brandColors.secondaryLight,
    aiBorder: brandColors.secondaryBorder,
    aiText: brandColors.secondaryDark,
    fabDark: brandColors.fabDark,
  },
};
