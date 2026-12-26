"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { MessageCircle, Sparkles } from "lucide-react";
import Link from "next/link";
import type { MouseEvent, Ref, UIEvent } from "react";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { EmptyState } from "@/components/molecules/EmptyState";
import { CHAT_STARTER_PROMPTS } from "@/constants/chat";
import { PATH } from "@/constants/paths";
import type { ChatAction, ChatQuickReply } from "@/schemas/chat.schema";
import { radiusTokens } from "@/theme";
import type { ChatDayGroup } from "@/utils/chatGrouping";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatActionCard } from "./ChatActionCard";
import { ChatMessageItem } from "./ChatMessageItem";
import { ChatStreamingBubble } from "./ChatStreamingBubble";
// #endregion

// #region INTERFACE
export interface ChatMessageListProps {
  listRef: Ref<HTMLDivElement>;
  dayGroups: ChatDayGroup[];
  family: boolean;
  memberCount?: number;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  hasPendingInList: boolean;
  pressingMessageId: string | null;
  highlightedMessageId: string | null;
  aiPending: boolean;
  statusLabel: string | null;
  streamText: string;
  failedError?: string | null;
  actions?: ChatAction[];
  busyActionId?: string | null;
  onQuickReply?: (reply: ChatQuickReply) => void;
  onConfirmAction?: (action: ChatAction) => void;
  onEditAction?: (action: ChatAction) => void;
  onCancelAction?: (action: ChatAction) => void;
  onScroll: (event: UIEvent<HTMLDivElement>) => void;
  onFetchOlder: () => void;
  onReplyQuoteClick: (replyId: string) => void;
  onBubbleContextMenu: (event: MouseEvent<HTMLElement>, id: string) => void;
  onStopStream: () => void;
  onRetryStream: () => void;
  onSendStarter: (prompt: string) => void;
}
// #endregion

// #region MAIN RENDER
export function ChatMessageList({
  listRef,
  dayGroups,
  family,
  memberCount,
  hasNextPage,
  isFetchingNextPage,
  hasPendingInList,
  pressingMessageId,
  highlightedMessageId,
  aiPending,
  statusLabel,
  streamText,
  failedError,
  actions = [],
  busyActionId,
  onQuickReply,
  onConfirmAction,
  onEditAction,
  onCancelAction,
  onScroll,
  onFetchOlder,
  onReplyQuoteClick,
  onBubbleContextMenu,
  onStopStream,
  onRetryStream,
  onSendStarter,
}: ChatMessageListProps) {
  const actionsByMessageId = new Map<string, ChatAction>();
  const orphanActions: ChatAction[] = [];
  const visibleMessageIds = new Set(
    dayGroups.flatMap((g) => g.items.map((item) => item.message.id)),
  );
  let latestAssistantId: string | undefined;
  for (const group of dayGroups) {
    for (const item of group.items) {
      if (item.message.role === "assistant") {
        latestAssistantId = item.message.id;
      }
    }
  }
  for (const action of actions) {
    if (
      action.assistantMessageId &&
      visibleMessageIds.has(action.assistantMessageId)
    ) {
      if (!actionsByMessageId.has(action.assistantMessageId)) {
        actionsByMessageId.set(action.assistantMessageId, action);
      }
    } else if (action.status === "pending") {
      orphanActions.push(action);
    }
  }
  return (
    <Box
      sx={styles.list}
      ref={listRef}
      role="log"
      aria-label="Pesan percakapan"
      onScroll={onScroll}
    >
      {hasNextPage && (
        <Button loading={isFetchingNextPage} onClick={onFetchOlder}>
          Muat pesan sebelumnya
        </Button>
      )}
      {dayGroups.length > 0 ? (
        <>
          {dayGroups.map((group, groupIndex) => (
            <Box key={group.dateKey} sx={styles.dayGroup}>
              <Box sx={styles.dayHeader}>
                <Box sx={styles.dayPill}>
                  <Typography variant="caption" color="text.secondary">
                    {group.label}
                  </Typography>
                </Box>
                {family && groupIndex === 0 && memberCount !== undefined && (
                  <Typography variant="caption" color="text.secondary">
                    {memberCount} anggota
                  </Typography>
                )}
              </Box>
              {group.items.map((item) => (
                <ChatMessageItem
                  key={item.message.id}
                  item={item}
                  pressing={pressingMessageId === item.message.id}
                  highlighted={highlightedMessageId === item.message.id}
                  family={family}
                  isLatestAssistant={item.message.id === latestAssistantId}
                  action={actionsByMessageId.get(item.message.id)}
                  busyActionId={busyActionId}
                  onQuickReply={onQuickReply}
                  onConfirmAction={onConfirmAction}
                  onEditAction={onEditAction}
                  onCancelAction={onCancelAction}
                  onReplyQuoteClick={onReplyQuoteClick}
                  onContextMenu={onBubbleContextMenu}
                />
              ))}
            </Box>
          ))}
          {orphanActions.map((action) =>
            onConfirmAction && onEditAction && onCancelAction ? (
              <ChatActionCard
                key={action.id}
                action={action}
                family={family}
                busy={busyActionId === action.id}
                onConfirm={onConfirmAction}
                onEdit={onEditAction}
                onCancel={onCancelAction}
              />
            ) : null,
          )}
          <ChatStreamingBubble
            visible={aiPending}
            statusLabel={statusLabel}
            streamText={streamText}
            failedError={failedError}
            onStop={onStopStream}
            onRetry={onRetryStream}
          />
        </>
      ) : (
        <>
          <EmptyState
            icon={family ? <MessageCircle /> : <Sparkles />}
            title={
              family ? "Mulai obrolan keluarga" : "Apa yang ingin kamu bahas?"
            }
            description={
              family
                ? "Kirim pesan ke anggota buku kas, atau sebut @AI / aktifkan Tanya AI untuk bertanya ke Kasin AI."
                : "Percakapan ini hanya bisa kamu lihat."
            }
          />
          {!family && (
            <Box sx={styles.starters}>
              {CHAT_STARTER_PROMPTS.map((prompt) => (
                <ChoiceChip
                  key={prompt}
                  label={prompt}
                  tone="ai"
                  onClick={() => onSendStarter(prompt)}
                />
              ))}
            </Box>
          )}
        </>
      )}
      {!family && dayGroups.length === 0 && !hasPendingInList && (
        <Button
          variant="outlined"
          color="secondary"
          component={Link}
          href={`${PATH.chat}?view=history`}
        >
          Riwayat chat pribadi
        </Button>
      )}
    </Box>
  );
}
// #endregion

// #region STYLES
const styles = generateSxStyle({
  list: {
    display: "flex",
    flex: 1,
    gap: 3,
    minHeight: 0,
    flexDirection: "column",
    mx: -4,
    px: 4,
    pb: 2,
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",
    "&[data-chat-releasing='true'] [data-chat-slide]": {
      transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
    },
    "&[data-chat-releasing='true'] [data-chat-time]": {
      transition:
        "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease",
    },
  },
  dayGroup: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
  },
  dayHeader: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 0.75,
    py: 2.5,
  },
  dayPill: {
    bgcolor: "grey.100",
    borderRadius: `${radiusTokens.pill}px`,
    px: 3,
    py: 0.75,
  },
  starters: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 2,
  },
});
// #endregion
