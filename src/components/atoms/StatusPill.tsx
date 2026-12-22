"use client";

// #region IMPORT
import Chip, { type ChipProps } from "@mui/material/Chip";
import { styled } from "@mui/material/styles";
// #endregion

// #region INTERFACE
export type StatusPillTone =
  | "brand"
  | "ai"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

export interface StatusPillProps {
  label: string;
  tone?: StatusPillTone;
  size?: "sm" | "md";
  icon?: ChipProps["icon"];
}
// #endregion

// #region MAIN RENDER
export const StatusPill = ({
  label,
  tone = "neutral",
  size = "md",
  icon,
}: StatusPillProps) => (
  <StyledStatusChip
    component="span"
    variant="outlined"
    size={size === "sm" ? "small" : "medium"}
    label={label}
    icon={icon}
    tone={tone}
    pillSize={size}
  />
);
// #endregion

// #region STYLES
const StyledStatusChip = styled(Chip, {
  shouldForwardProp: (prop) =>
    prop !== "tone" &&
    prop !== "pillSize" &&
    prop !== "ownerState" &&
    prop !== "theme" &&
    prop !== "as" &&
    prop !== "sx",
})<
  Pick<ChipProps<"span">, "component"> & {
    tone: StatusPillTone;
    pillSize: "sm" | "md";
  }
>(({ theme, tone, pillSize }) => {
  const tonePalette: Record<
    StatusPillTone,
    { backgroundColor: string; color: string; borderColor: string }
  > = {
    brand: {
      backgroundColor: theme.palette.brand.pinkWash,
      color: theme.palette.primary.dark,
      borderColor: theme.palette.brand.babyPink,
    },
    ai: {
      backgroundColor: theme.palette.brand.aiBg,
      color: theme.palette.brand.aiText,
      borderColor: theme.palette.brand.aiBorder,
    },
    success: {
      backgroundColor: theme.palette.category.saving.pillBg ?? "",
      color: theme.palette.category.saving.text,
      borderColor: theme.palette.category.saving.border,
    },
    warning: {
      backgroundColor: theme.palette.category.pendidikan.bg,
      color: theme.palette.category.pendidikan.text,
      borderColor: theme.palette.category.pendidikan.border,
    },
    error: {
      backgroundColor: theme.palette.category.cicilan.bg,
      color: theme.palette.category.cicilan.text,
      borderColor: theme.palette.category.cicilan.border,
    },
    info: {
      backgroundColor: theme.palette.category.operasional.bg,
      color: theme.palette.category.operasional.text,
      borderColor: theme.palette.category.operasional.border,
    },
    neutral: {
      backgroundColor: theme.palette.grey[100],
      color: theme.palette.grey[700],
      borderColor: theme.palette.divider,
    },
  };
  const colors = tonePalette[tone];
  return {
    "&.MuiChip-root.MuiChip-outlined": {
      ...colors,
      height: pillSize === "sm" ? 24 : 28,
      "& .MuiChip-label": {
        ...(pillSize === "sm"
          ? theme.typography.caption
          : theme.typography.labelSemibold),
        fontWeight: 600,
        paddingLeft: theme.spacing(pillSize === "sm" ? 2 : 2.5),
        paddingRight: theme.spacing(pillSize === "sm" ? 2 : 2.5),
      },
      "& .MuiChip-icon": {
        marginLeft: theme.spacing(pillSize === "sm" ? 1.5 : 2),
        marginRight: theme.spacing(pillSize === "sm" ? -1 : -1.25),
      },
    },
  };
});
// #endregion
