"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import Typography from "@mui/material/Typography";
import { ChevronDown } from "lucide-react";
import {
  Controller,
  type FieldValues,
  type Path,
  useFormContext,
} from "react-hook-form";
import type { FormSelectOption } from "@/components/molecules/FormSelectField";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export type TileSelectTone = "neutral" | "blue" | "amber" | "white";

export interface TileSelectFieldProps {
  label: string;
  value: string;
  options: readonly FormSelectOption[];
  onChange: (value: string) => void;
  tone?: TileSelectTone;
  disabled?: boolean;
  error?: string;
}

export interface FormTileSelectFieldProps<T extends FieldValues>
  extends Omit<TileSelectFieldProps, "value" | "onChange" | "error"> {
  name: Path<T>;
  onValueChange?: (value: string) => void;
}

interface TileChevronProps {
  className?: string;
}
// #endregion

// #region MAIN RENDER
const TileChevron = ({ className }: TileChevronProps) => (
  <ChevronDown className={className} size={14} />
);

const LABEL_COLOR_MAP = {
  neutral: "text.secondary",
  white: "text.secondary",
  blue: "category.operasional.text",
  amber: "category.pendidikan.text",
} as const;

export const TileSelectField = ({
  label,
  value,
  options,
  onChange,
  tone = "neutral",
  disabled = false,
  error,
}: TileSelectFieldProps) => (
  <Box
    sx={[
      styles.tile,
      styles[tone],
      disabled ? styles.disabledTile : null,
      error ? styles.errorTile : null,
    ]}
  >
    <Typography variant="caption" color={LABEL_COLOR_MAP[tone]}>
      {label}
    </Typography>
    <Select
      variant="standard"
      disableUnderline
      fullWidth
      disabled={disabled}
      value={
        options.some((option) => option.value === "") &&
        !options.some((option) => option.value === value)
          ? ""
          : value
      }
      displayEmpty={options.some((option) => option.value === "")}
      inputProps={{ "aria-label": label }}
      onChange={(event) => onChange(event.target.value)}
      IconComponent={TileChevron}
      sx={[
        styles.select,
        tone === "blue"
          ? styles.blueText
          : tone === "amber"
            ? styles.amberText
            : styles.primaryText,
      ]}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </Select>
    {error && (
      <Typography variant="caption" color="error.main">
        {error}
      </Typography>
    )}
  </Box>
);

export const FormTileSelectField = <T extends FieldValues>({
  name,
  onValueChange,
  ...props
}: FormTileSelectFieldProps<T>) => {
  const { control } = useFormContext<T>();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TileSelectField
          {...props}
          value={String(field.value ?? "")}
          onChange={(nextValue) => {
            field.onChange(nextValue);
            onValueChange?.(nextValue);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  tile: {
    px: 3,
    py: 2,
    borderRadius: `${radiusTokens.sm}px`,
    border: 1,
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
    transition: "border-color 150ms ease",
    "&:focus-within": {
      borderColor: "brand.pink",
    },
  },
  neutral: {
    bgcolor: "grey.50",
    borderColor: "divider",
  },
  white: {
    bgcolor: "background.paper",
    borderColor: "divider",
  },
  blue: {
    bgcolor: "category.operasional.bg",
    borderColor: "category.operasional.border",
  },
  amber: {
    bgcolor: "category.pendidikan.bg",
    borderColor: "category.pendidikan.border",
  },
  disabledTile: {
    opacity: 0.6,
  },
  errorTile: {
    borderColor: "error.main",
  },
  select: {
    typography: "body2Semibold",
    "& .MuiSelect-select": {
      padding: 0,
      paddingRight: "20px !important",
      minHeight: "unset",
      backgroundColor: "transparent !important",
    },
    "& .MuiSelect-icon": {
      right: 0,
      color: "inherit",
    },
  },
  primaryText: {
    color: "text.primary",
  },
  blueText: {
    color: "category.operasional.text",
  },
  amberText: {
    color: "category.pendidikan.text",
  },
});
// #endregion
