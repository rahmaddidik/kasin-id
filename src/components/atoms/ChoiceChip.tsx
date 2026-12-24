"use client";

// #region IMPORT
import Chip, { type ChipProps } from "@mui/material/Chip";
import { alpha, styled } from "@mui/material/styles";
import { radiusTokens } from "@/theme";
import type { AccountBadgeColor, CategoryGroupKey } from "@/types/domain";

// #endregion

// #region INTERFACE
interface ChoiceChipProps
  extends Pick<ChipProps, "label" | "icon" | "size" | "disabled"> {
  onClick: () => void;
  selected?: boolean;
  tone?:
    | "primary"
    | "pink"
    | "ai"
    | "success"
    | "warning"
    | "error"
    | CategoryGroupKey
    | AccountBadgeColor;
  shape?: "pill" | "rounded";
  density?: "regular" | "grid";
}
// #endregion

// #region MAIN RENDER
export const ChoiceChip = ({
  selected,
  tone = "primary",
  shape = "pill",
  density = "regular",
  ...props
}: ChoiceChipProps) => (
  <StyledChip
    {...props}
    component="button"
    type="button"
    clickable
    nativeButton
    variant="outlined"
    aria-pressed={selected}
    isSelected={selected === true}
    tone={tone}
    shape={shape}
    density={density}
  />
);
// #endregion

// #region STYLES
const StyledChip = styled(Chip, {
  shouldForwardProp: (prop) =>
    prop !== "isSelected" &&
    prop !== "tone" &&
    prop !== "shape" &&
    prop !== "density" &&
    prop !== "ownerState" &&
    prop !== "theme" &&
    prop !== "as" &&
    prop !== "sx",
})<
  Pick<ChoiceChipProps, "tone" | "shape" | "density"> &
    Pick<ChipProps<"button">, "component" | "type"> & { isSelected: boolean }
>(({ theme, isSelected, tone, shape, density }) => {
  const filledPalette = {
    backgroundColor: theme.palette.primary.main,
    color: theme.palette.primary.contrastText,
    borderColor: theme.palette.primary.main,
  };
  const tonePalette = {
    primary: filledPalette,
    pink: {
      backgroundColor: theme.palette.brand.pinkWash,
      color: theme.palette.primary.dark,
      borderColor: theme.palette.brand.pink,
    },
    ai: {
      backgroundColor: theme.palette.brand.aiBg,
      color: theme.palette.brand.aiText,
      borderColor: theme.palette.brand.aiBorder,
    },
    success: {
      backgroundColor: theme.palette.success.light,
      color: theme.palette.success.main,
      borderColor: theme.palette.category.saving.bar,
    },
    warning: {
      backgroundColor: theme.palette.warning.light,
      color: theme.palette.warning.main,
      borderColor: theme.palette.warning.main,
    },
    error: {
      backgroundColor: theme.palette.error.light,
      color: theme.palette.error.main,
      borderColor: theme.palette.error.main,
    },
  };
  const category =
    tone && tone in theme.palette.category
      ? theme.palette.category[tone as CategoryGroupKey]
      : undefined;
  const activePalette = category
    ? {
        ...filledPalette,
        backgroundColor: alpha(category.bar, 0.15),
        color: category.bar,
        borderColor: category.bar,
      }
    : tonePalette[(tone ?? "primary") as keyof typeof tonePalette];
  const colors = isSelected
    ? activePalette
    : {
        backgroundColor: theme.palette.background.paper,
        color: theme.palette.text.secondary,
        borderColor: theme.palette.divider,
      };
  return {
    ...colors,
    width: density === "grid" ? "100%" : undefined,
    minWidth:
      density === "grid"
        ? 0
        : shape === "rounded" && tone === "warning"
          ? 56
          : undefined,
    borderRadius: shape === "rounded" ? radiusTokens.sm : radiusTokens.pill,
    "&.MuiChip-root .MuiChip-label": {
      fontWeight: isSelected ? 600 : 500,
      ...(density === "grid" && {
        fontSize: theme.typography.caption.fontSize,
        paddingLeft: theme.spacing(1),
        paddingRight: theme.spacing(1),
      }),
    },
    "&.MuiChip-clickable:hover": colors,
    "&.Mui-focusVisible": {
      ...colors,
      outline: `2px solid ${theme.palette.primary.main}`,
      outlineOffset: 2,
    },
  };
});
// #endregion
