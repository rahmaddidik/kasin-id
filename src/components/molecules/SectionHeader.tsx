"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
type SectionHeaderAction = {
  label: string;
  icon?: LucideIcon;
} & (
  | { href: string; onClick?: never; disabled?: never }
  | { href?: never; onClick: () => void; disabled?: boolean }
);

export interface SectionHeaderProps {
  title: string;
  action?: SectionHeaderAction;
}
// #endregion

// #region MAIN RENDER
export const SectionHeader = ({ title, action }: SectionHeaderProps) => {
  const ActionIcon = action?.icon;

  return (
    <Box sx={styles.root}>
      <Typography variant="h3" color="text.primary" sx={styles.title}>
        {title}
      </Typography>
      {action && (
        <Button
          component={action.href ? Link : "button"}
          href={action.href}
          onClick={action.onClick}
          disabled={action.disabled}
          variant="text"
          color="primary"
          size="medium"
          startIcon={
            ActionIcon && <ActionIcon size={sizeTokens.iconSizeSmall} />
          }
        >
          <Typography variant="labelSemibold" component="span" color="inherit">
            {action.label}
          </Typography>
        </Button>
      )}
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1.5,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
});
// #endregion
