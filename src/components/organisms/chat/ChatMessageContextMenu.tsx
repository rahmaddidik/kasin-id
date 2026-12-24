"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Modal from "@mui/material/Modal";
import Paper from "@mui/material/Paper";
import { alpha } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { Copy, Reply, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import type { ChatRoom } from "@/schemas/chat.schema";
import { elevationTokens, radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatBubble } from "./ChatBubble";
// #endregion

// #region INTERFACE
export interface ChatMessageContextMenuProps {
  message: ChatRoom["messages"][number] | null;
  dayLabel?: string;
  timeLabel?: string;
  onClose: () => void;
  onReply: (message: ChatRoom["messages"][number]) => void;
  onCopy: (message: ChatRoom["messages"][number]) => void;
  onDelete: (message: ChatRoom["messages"][number]) => void;
}
// #endregion

// #region MAIN RENDER
export function ChatMessageContextMenu({
  message,
  dayLabel,
  timeLabel,
  onClose,
  onReply,
  onCopy,
  onDelete,
}: ChatMessageContextMenuProps) {
  const isAssistant = message?.role === "assistant";

  return (
    <Modal
      open={Boolean(message)}
      onClose={onClose}
      aria-label="Menu pesan"
      slotProps={{
        backdrop: {
          sx: styles.backdrop,
        },
      }}
    >
      <Box sx={styles.overlay} onClick={onClose}>
        {message && (
          <Box
            component={motion.div}
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 28 }}
            onClick={(event) => event.stopPropagation()}
            sx={[
              styles.sheet,
              message.mine ? styles.sheetMine : styles.sheetOther,
            ]}
          >
            {(dayLabel || timeLabel) && (
              <Box sx={styles.timePill}>
                <Typography variant="caption" color="text.secondary">
                  {[dayLabel, timeLabel].filter(Boolean).join(" · ")}
                </Typography>
              </Box>
            )}

            <Box sx={styles.bubblePreview}>
              <ChatBubble
                own={message.mine}
                assistant={isAssistant}
                hasTail
                body={message.body}
                reply={message.reply}
                metadata={message.metadata}
              />
            </Box>

            <Paper sx={styles.menuCard}>
              <List disablePadding>
                <ListItemButton
                  onClick={() => {
                    onReply(message);
                    onClose();
                  }}
                  sx={styles.menuItem}
                >
                  <ListItemIcon sx={styles.menuIcon}>
                    <Reply size={sizeTokens.iconSizeSmall} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Reply"
                    slotProps={{ primary: { variant: "body2Medium" } }}
                  />
                </ListItemButton>
                <Divider />
                <ListItemButton
                  onClick={() => {
                    onCopy(message);
                    onClose();
                  }}
                  sx={styles.menuItem}
                >
                  <ListItemIcon sx={styles.menuIcon}>
                    <Copy size={sizeTokens.iconSizeSmall} />
                  </ListItemIcon>
                  <ListItemText
                    primary="Copy"
                    slotProps={{ primary: { variant: "body2Medium" } }}
                  />
                </ListItemButton>
                {message.mine && (
                  <>
                    <Divider />
                    <ListItemButton
                      onClick={() => {
                        onDelete(message);
                        onClose();
                      }}
                      sx={styles.menuItem}
                    >
                      <ListItemIcon sx={styles.deleteIcon}>
                        <Trash2 size={sizeTokens.iconSizeSmall} />
                      </ListItemIcon>
                      <ListItemText
                        primary="Hapus"
                        slotProps={{
                          primary: {
                            variant: "body2Medium",
                            color: "error.main",
                          },
                        }}
                      />
                    </ListItemButton>
                  </>
                )}
              </List>
            </Paper>
          </Box>
        )}
      </Box>
    </Modal>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  backdrop: {
    backdropFilter: "blur(10px)",
    backgroundColor: (theme) => alpha(theme.palette.grey[900], 0.28),
  },
  overlay: {
    position: "fixed",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    px: 4,
    outline: "none",
  },
  sheet: {
    width: "100%",
    maxWidth: sizeTokens.mobileMaxWidth - 32,
    display: "flex",
    flexDirection: "column",
    gap: 2.5,
  },
  sheetMine: {
    alignItems: "flex-end",
  },
  sheetOther: {
    alignItems: "flex-start",
  },
  timePill: {
    bgcolor: "background.paper",
    borderRadius: `${radiusTokens.pill}px`,
    px: 3,
    py: 0.75,
    boxShadow: elevationTokens.level1,
  },
  bubblePreview: {
    maxWidth: "85%",
    maxHeight: "42dvh",
    overflowY: "auto",
    overflowX: "visible",
    pr: 1.5,
    pl: 1.5,
    pb: 1,
  },
  menuCard: {
    width: 216,
    borderRadius: `${radiusTokens.lg}px`,
    boxShadow: elevationTokens.level2,
    overflow: "hidden",
  },
  menuItem: {
    minHeight: sizeTokens.touchTargetMin,
    px: 3.5,
    gap: 2.5,
  },
  menuIcon: {
    minWidth: "unset",
    color: "text.primary",
  },
  deleteIcon: {
    minWidth: "unset",
    color: "error.main",
  },
});
// #endregion
