"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { RefreshCw, Sparkles } from "lucide-react";
import { StatusPill } from "@/components/atoms/StatusPill";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface AnalyticsHealthCardProps {
  title: string;
  badgeLabel: string;
  badgePositive: boolean;
  description: string;
  isRefreshing: boolean;
  canRefresh: boolean;
  onRefresh: () => void;
}
// #endregion

// #region MAIN RENDER
export const AnalyticsHealthCard = ({
  title,
  badgeLabel,
  badgePositive,
  description,
  isRefreshing,
  canRefresh,
  onRefresh,
}: AnalyticsHealthCardProps) => (
  <Card sx={styles.healthCard}>
    <Box sx={styles.healthTopRow}>
      <Box sx={styles.healthLeft}>
        <Sparkles size={16} />
        <Typography variant="body2Semibold" color="brand.aiText">
          {title}
        </Typography>
      </Box>
      <Box sx={styles.healthRight}>
        <StatusPill
          size="sm"
          tone={badgePositive ? "success" : "error"}
          label={badgeLabel}
        />
        <IconButton
          aria-label="Perbarui Insight Kasin.ID"
          size="small"
          disabled={isRefreshing || !canRefresh}
          onClick={onRefresh}
          sx={styles.refreshIconBtn}
        >
          <RefreshCw size={14} />
        </IconButton>
      </Box>
    </Box>

    <Typography variant="caption" color="brand.aiText">
      {description}
    </Typography>
  </Card>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  healthCard: {
    p: 3,
    bgcolor: "brand.aiBg",
    border: 1,
    borderColor: "brand.aiBorder",
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  healthTopRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  healthLeft: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    color: "brand.aiPurple",
  },
  healthRight: {
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
  refreshIconBtn: {
    border: 1,
    borderColor: "brand.aiBorder",
    bgcolor: "background.paper",
    color: "brand.aiPurple",
  },
});
// #endregion
