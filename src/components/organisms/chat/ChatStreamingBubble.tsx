"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { RotateCcw, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatAvatar } from "./ChatAvatar";
import { ChatBubble } from "./ChatBubble";
import { ChatMessageText } from "./ChatMessageText";
// #endregion

// #region INTERFACE
export interface ChatStreamingBubbleProps {
  visible: boolean;
  statusLabel: string | null;
  streamText: string;
  failedError?: string | null;
  onStop: () => void;
  onRetry: () => void;
}

const TYPING_DOT_DELAYS = [0, 0.16, 0.32] as const;

const TYPING_DOT_ANIMATE = {
  y: [0, -4, 0],
  opacity: [0.35, 1, 0.35],
  scale: [0.85, 1.1, 0.85],
};
// #endregion

// #region MAIN RENDER
export function ChatStreamingBubble({
  visible,
  statusLabel,
  streamText,
  failedError,
  onStop,
  onRetry,
}: ChatStreamingBubbleProps) {
  if (!visible && !failedError) return null;

  const typingDots = (
    <Box aria-label="Kasin AI sedang mengetik" sx={styles.dotsRow}>
      {TYPING_DOT_DELAYS.map((delay) => (
        <Box
          key={delay}
          component={motion.span}
          aria-hidden="true"
          animate={TYPING_DOT_ANIMATE}
          transition={{
            duration: 1.05,
            delay,
            repeat: Number.POSITIVE_INFINITY,
            ease: "easeInOut",
          }}
          sx={styles.dot}
        />
      ))}
    </Box>
  );

  return (
    <Box sx={styles.root}>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={styles.senderName}
      >
        Kasin AI
      </Typography>
      {failedError ? (
        <Box sx={styles.row}>
          <Box sx={styles.avatarSlot}>
            <ChatAvatar author="Kasin AI" assistant />
          </Box>
          <Alert
            severity="error"
            action={
              <Button
                size="small"
                startIcon={<RotateCcw size={sizeTokens.iconSizeSmall} />}
                onClick={onRetry}
              >
                Coba lagi
              </Button>
            }
          >
            {failedError}
          </Alert>
        </Box>
      ) : (
        <>
          <Box sx={styles.row}>
            <Box sx={styles.avatarSlot}>
              <ChatAvatar author="Kasin AI" assistant />
            </Box>
            <Box sx={styles.bubbleWrap}>
              <ChatBubble own={false} assistant hasTail>
                {streamText ? (
                  <Box sx={styles.streamContent}>
                    <ChatMessageText text={streamText} formatted />
                    {typingDots}
                  </Box>
                ) : (
                  <Box sx={styles.typingContent}>
                    {typingDots}
                    {statusLabel && (
                      <AnimatePresence mode="wait">
                        <Box
                          key={statusLabel}
                          component={motion.span}
                          initial={{ opacity: 0, y: 2 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -2 }}
                          transition={{ duration: 0.18 }}
                        >
                          <Typography variant="caption" color="brand.aiText">
                            {statusLabel}
                          </Typography>
                        </Box>
                      </AnimatePresence>
                    )}
                  </Box>
                )}
              </ChatBubble>
            </Box>
          </Box>
          <Box sx={styles.actions}>
            <Button
              size="small"
              variant="text"
              color="secondary"
              startIcon={<Square size={14} />}
              onClick={onStop}
            >
              Hentikan
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexShrink: 0,
    flexDirection: "column",
    alignItems: "flex-start",
    alignSelf: "flex-start",
    maxWidth: "84%",
    mt: 2.5,
  },
  senderName: {
    ml: `${sizeTokens.chatAvatarSize + 8}px`,
    mb: 0.75,
  },
  row: {
    display: "flex",
    alignItems: "flex-end",
    gap: 2,
    maxWidth: "100%",
  },
  avatarSlot: {
    width: sizeTokens.chatAvatarSize,
    flexShrink: 0,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
  },
  bubbleWrap: {
    minWidth: 0,
    maxWidth: "100%",
  },
  typingContent: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    minHeight: 20,
  },
  streamContent: {
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
  },
  dotsRow: {
    display: "inline-flex",
    alignItems: "center",
    gap: 1,
    py: 0.5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.aiText",
    display: "inline-block",
  },
  actions: {
    ml: `${sizeTokens.chatAvatarSize + 8}px`,
    mt: 0.75,
  },
});
// #endregion
