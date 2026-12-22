"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import {
  Controller,
  type FieldPath,
  type FieldValues,
  useFormContext,
} from "react-hook-form";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface FormSwitchCardProps<T extends FieldValues> {
  name: FieldPath<T>;
  title: string;
  description: string;
  disabled?: boolean;
}
// #endregion

// #region MAIN RENDER
export function FormSwitchCard<T extends FieldValues>({
  name,
  title,
  description,
  disabled = false,
}: FormSwitchCardProps<T>) {
  const { control } = useFormContext<T>();

  return (
    <Card sx={styles.toggleCard}>
      <Box sx={styles.toggleMeta}>
        <Typography variant="body2Semibold">{title}</Typography>
        <Typography variant="caption" color="text.secondary">
          {description}
        </Typography>
      </Box>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <Switch
            checked={Boolean(field.value)}
            disabled={disabled}
            onChange={(_, checked) => field.onChange(checked)}
          />
        )}
      />
    </Card>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  toggleCard: {
    p: 3,
    bgcolor: "grey.50",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
  },
  toggleMeta: {
    display: "flex",
    flexDirection: "column",
    gap: 0.25,
  },
});
// #endregion
