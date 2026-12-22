// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { radiusTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}
// #endregion

// #region MAIN RENDER
export const EmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) => (
  <Card sx={styles.card}>
    <Box sx={styles.iconBox}>{icon}</Box>
    <Typography variant="subtitle2" align="center">
      {title}
    </Typography>
    <Typography variant="body2" color="text.secondary" align="center">
      {description}
    </Typography>
    {actionLabel && onAction && (
      <Button
        variant="outlined"
        color="primary"
        size="small"
        onClick={onAction}
      >
        {actionLabel}
      </Button>
    )}
  </Card>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  card: {
    p: 5,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: `${radiusTokens.full}px`,
    bgcolor: "brand.pinkWash",
    color: "primary.main",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
});
// #endregion
