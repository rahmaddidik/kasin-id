"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { Reply } from "lucide-react";
import type { MouseEvent } from "react";
import type { ChatAction, ChatQuickReply } from "@/schemas/chat.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import type { GroupedChatMessage } from "@/utils/chatGrouping";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatActionCard } from "./ChatActionCard";
import { ChatAvatar } from "./ChatAvatar";
import { ChatBubble } from "./ChatBubble";
// #endregion

// #region INTERFACE
export interface ChatMessageItemProps {
  item: GroupedChatMessage;
  pressing: boolean;
  highlighted?: boolean;
  family?: boolean;
  isLatestAssistant?: boolean;
  action?: ChatAction;
  busyActionId?: string | null;
  onQuickReply?: (reply: ChatQuickReply) => void;
  onConfirmAction?: (action: ChatAction) => void;
  onEditAction?: (action: ChatAction) => void;
  onCancelAction?: (action: ChatAction) => void;
  onReplyQuoteClick?: (replyId: string) => void;
  onContextMenu: (event: MouseEvent<HTMLElement>, id: string) => void;
}
// #endregion

// #region MAIN RENDER
export function ChatMessageItem({
  item,
  pressing,
  highlighted = false,
  family = false,
  isLatestAssistant = false,
  action,
  busyActionId,
  onQuickReply,
  onConfirmAction,
  onEditAction,
  onCancelAction,
  onReplyQuoteClick,
  onContextMenu,
}: ChatMessageItemProps) {
  const { message, isFirstInGroup, isLastInGroup, isPending, timeLabel } = item;
  const isAssistant = message.role === "assistant";

  return (
    <Box
      data-chat-row-id={message.id}
      data-chat-pending={isPending ? "true" : undefined}
      sx={[
        styles.row,
        isFirstInGroup ? styles.rowGroupStart : styles.rowClusterNext,
        highlighted ? styles.rowHighlighted : null,
      ]}
    >
      <Box aria-hidden="true" data-reply-indicator="" sx={styles.replyHint}>
        <Reply size={sizeTokens.iconSizeSmall} />
      </Box>

      <Box data-chat-slide="" sx={styles.slideTrack}>
        {message.mine ? (
          <Box sx={styles.mineColumn}>
            <ChatBubble
              own
              assistant={false}
              hasTail={isLastInGroup}
              pressing={pressing}
              highlighted={highlighted}
              interactive={!isPending}
              body={message.body}
              reply={message.reply}
              metadata={message.metadata}
              onReplyQuoteClick={onReplyQuoteClick}
              onContextMenu={(event) => onContextMenu(event, message.id)}
            />
          </Box>
        ) : (
          <Box sx={styles.otherColumn}>
            {isFirstInGroup && (
              <Typography
                variant="caption"
                color="text.secondary"
                sx={styles.senderName}
              >
                {message.author}
              </Typography>
            )}
            <Box sx={styles.otherRow}>
              <Box sx={styles.avatarSlot}>
                {isLastInGroup && (
                  <ChatAvatar author={message.author} assistant={isAssistant} />
                )}
              </Box>
              <Box sx={styles.otherBubbleWrap}>
                <ChatBubble
                  own={false}
                  assistant={isAssistant}
                  hasTail={isLastInGroup}
                  pressing={pressing}
                  highlighted={highlighted}
                  interactive={!isPending}
                  body={message.body}
                  reply={message.reply}
                  metadata={message.metadata}
                  family={family}
                  showQuickReplies={isLatestAssistant}
                  onQuickReply={onQuickReply}
                  onReplyQuoteClick={onReplyQuoteClick}
                  onContextMenu={(event) => onContextMenu(event, message.id)}
                />
                {action &&
                  onConfirmAction &&
                  onEditAction &&
                  onCancelAction && (
                    <ChatActionCard
                      action={action}
                      family={family}
                      busy={busyActionId === action.id}
                      onConfirm={onConfirmAction}
                      onEdit={onEditAction}
                      onCancel={onCancelAction}
                    />
                  )}
              </Box>
            </Box>
          </Box>
        )}
      </Box>

      <Box aria-hidden="true" data-chat-time="" sx={styles.timeReveal}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={styles.timeText}
        >
          {timeLabel}
        </Typography>
      </Box>
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  row: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    borderRadius: `${radiusTokens.md}px`,
    transition: "background-color 280ms ease",
    "&[data-row-releasing='true'] [data-chat-slide]": {
      transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
    },
    "&[data-row-releasing='true'] [data-reply-indicator]": {
      transition:
        "opacity 220ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
    },
    "&[data-reply-ready='true'] [data-reply-indicator]": {
      bgcolor: "brand.pinkSoft",
      color: "primary.main",
      transform: "translateY(-50%) scale(1.12)",
    },
  },
  rowGroupStart: {
    mt: 2.5,
  },
  rowClusterNext: {
    mt: 0.75,
  },
  rowHighlighted: {
    bgcolor: "brand.pinkWash",
  },
  replyHint: {
    position: "absolute",
    left: 0,
    top: "50%",
    width: 32,
    height: 32,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.100",
    color: "text.secondary",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    pointerEvents: "none",
    opacity: "var(--row-reply-progress, 0)",
    transform:
      "translateY(-50%) scale(calc(0.65 + 0.35 * var(--row-reply-progress, 0)))",
  },
  slideTrack: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    transform:
      "translate3d(calc(var(--chat-time-offset, 0px) + var(--row-reply-offset, 0px)), 0, 0)",
    willChange: "transform",
  },
  mineColumn: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-end",
    alignSelf: "flex-end",
    maxWidth: "80%",
  },
  otherColumn: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    alignSelf: "flex-start",
    maxWidth: "84%",
  },
  senderName: {
    ml: `${sizeTokens.chatAvatarSize + 8}px`,
    mb: 0.75,
    overflowWrap: "anywhere",
  },
  otherRow: {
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
  otherBubbleWrap: {
    minWidth: 0,
    maxWidth: "100%",
  },
  timeReveal: {
    position: "absolute",
    right: -52,
    top: "50%",
    width: 44,
    textAlign: "right",
    pointerEvents: "none",
    opacity: "var(--chat-time-opacity, 0)",
    transform: "translate3d(var(--chat-time-offset, 0px), -50%, 0)",
  },
  timeText: {
    fontVariantNumeric: "tabular-nums",
  },
});
// #endregion
