"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ShieldCheck, Trash2, Wallet } from "lucide-react";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ChatRoomContextBarProps {
  family: boolean;
  householdName?: string;
  quotaLabel: string;
  canDeletePrivate: boolean;
  onDeletePrivate: () => void;
}
// #endregion

// #region MAIN RENDER
export function ChatRoomContextBar({
  family,
  householdName,
  quotaLabel,
  canDeletePrivate,
  onDeletePrivate,
}: ChatRoomContextBarProps) {
  return (
    <>
      <Box sx={styles.context}>
        {family ? (
          <Wallet size={sizeTokens.iconSizeSmall} />
        ) : (
          <ShieldCheck size={sizeTokens.iconSizeSmall} />
        )}
        <Typography
          variant="body2Semibold"
          color="text.secondary"
          sx={styles.name}
        >
          {householdName}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {quotaLabel}
        </Typography>
        {canDeletePrivate && (
          <IconButton
            aria-label="Hapus chat pribadi"
            onClick={onDeletePrivate}
            sx={styles.action}
          >
            <Trash2 size={sizeTokens.iconSize} />
          </IconButton>
        )}
      </Box>
      <Divider sx={styles.divider} />
    </>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  context: { display: "flex", alignItems: "center", gap: 2 },
  name: { flex: 1, minWidth: 0, overflowWrap: "anywhere" },
  divider: { mx: -4 },
  action: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
  },
});
// #endregion
