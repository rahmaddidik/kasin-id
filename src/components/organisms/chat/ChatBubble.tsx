"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { alpha, styled, type Theme } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { StatusPill } from "@/components/atoms/StatusPill";
import type { ChatQuickReply, ChatRoom } from "@/schemas/chat.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import { formatDisplayTime } from "@/utils/dateFormat";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { ChatActionResultCard } from "./ChatActionResultCard";
import { ChatMessageText } from "./ChatMessageText";
// #endregion

// #region INTERFACE
export interface ChatBubbleProps {
  own: boolean;
  assistant: boolean;
  hasTail: boolean;
  pressing?: boolean;
  highlighted?: boolean;
  interactive?: boolean;
  body?: string;
  reply?: ChatRoom["messages"][number]["reply"];
  metadata?: ChatRoom["messages"][number]["metadata"];
  family?: boolean;
  showQuickReplies?: boolean;
  onQuickReply?: (reply: ChatQuickReply) => void;
  onReplyQuoteClick?: (replyId: string) => void;
  onContextMenu?: MouseEventHandler<HTMLDivElement>;
  children?: ReactNode;
}
// #endregion

// #region MAIN RENDER
export function ChatBubble({
  own,
  assistant,
  hasTail,
  pressing = false,
  highlighted = false,
  interactive = false,
  body,
  reply,
  metadata,
  family = false,
  showQuickReplies = false,
  onQuickReply,
  onReplyQuoteClick,
  onContextMenu,
  children,
}: ChatBubbleProps) {
  const links = metadata?.links ?? [];
  const quickReplies = showQuickReplies ? (metadata?.quickReplies ?? []) : [];
  const actionResult = metadata?.actionResult;
  const dataFetchedAt = metadata?.dataFetchedAt;
  const stopped = metadata?.stopped === true;
  const replyId = reply?.id;

  const quoteContent = reply ? (
    <>
      <Typography
        variant="caption"
        noWrap
        sx={[
          styles.quoteText,
          own ? styles.quoteAuthorOwn : styles.quoteAuthorOther,
        ]}
      >
        {reply.author}
      </Typography>
      <Typography
        variant="caption"
        noWrap
        sx={[
          styles.quoteText,
          own ? styles.quoteBodyOwn : styles.quoteBodyOther,
        ]}
      >
        {reply.body}
      </Typography>
    </>
  ) : null;

  return (
    <StyledBubble
      own={own}
      assistant={assistant}
      hasTail={hasTail}
      pressing={pressing}
      highlighted={highlighted}
      data-chat-bubble={interactive ? "true" : undefined}
      onContextMenu={onContextMenu}
    >
      {reply &&
        (replyId && onReplyQuoteClick ? (
          <QuoteButton
            type="button"
            variant="text"
            own={own}
            assistantReply={reply.role === "assistant"}
            data-chat-interactive="true"
            aria-label={`Lihat pesan asli dari ${reply.author}`}
            onClick={() => onReplyQuoteClick(replyId)}
          >
            {quoteContent}
          </QuoteButton>
        ) : (
          <QuoteBox own={own} assistantReply={reply.role === "assistant"}>
            {quoteContent}
          </QuoteBox>
        ))}
      {body !== undefined && (
        <ChatMessageText text={body} formatted={assistant} />
      )}
      {actionResult && (
        <ChatActionResultCard
          actionType={actionResult.actionType}
          title={actionResult.title}
          amount={actionResult.amount}
          transactionType={actionResult.transactionType}
          accountName={actionResult.accountName}
          categoryLabel={actionResult.categoryLabel}
          displayDate={actionResult.displayDate}
          impactSummary={actionResult.impactSummary}
          entityId={actionResult.entityId}
          family={family}
        />
      )}
      {children}
      {(links.length > 0 ||
        quickReplies.length > 0 ||
        dataFetchedAt ||
        stopped) && (
        <Box sx={styles.meta}>
          {stopped && <StatusPill label="Dihentikan" tone="warning" />}
          {quickReplies.length > 0 && onQuickReply && (
            <Box sx={styles.links}>
              {quickReplies.map((qr) => (
                <ChoiceChip
                  key={`${qr.label}:${qr.prompt}`}
                  label={qr.label}
                  tone="ai"
                  size="small"
                  data-chat-interactive="true"
                  onClick={() => onQuickReply(qr)}
                />
              ))}
            </Box>
          )}
          {dataFetchedAt && (
            <Typography
              variant="caption"
              color={own ? "inherit" : "text.secondary"}
              sx={own ? styles.metaTimeOwn : undefined}
            >
              Data per {formatDisplayTime(new Date(dataFetchedAt))}
            </Typography>
          )}
          {links.length > 0 && (
            <Box sx={styles.links}>
              {links.map((link) => (
                <Button
                  key={link.href}
                  component={Link}
                  href={link.href}
                  size="small"
                  variant="outlined"
                  color="secondary"
                  data-chat-interactive="true"
                  endIcon={<ArrowUpRight size={sizeTokens.iconSizeSmall} />}
                >
                  {link.label}
                </Button>
              ))}
            </Box>
          )}
        </Box>
      )}
    </StyledBubble>
  );
}
// #endregion

// #region STYLES
const TAIL_PATH =
  'path("M 2 14 L 12 4 L 13.5 4 C 13.5 10.5, 15.2 15, 19.2 18.4 C 19.8 18.9, 19.3 19.8, 18.4 19.6 C 13.6 18.8, 9.2 17.6, 4.2 15.8 Z")';

const StyledBubble = styled(Box, {
  shouldForwardProp: (prop) =>
    prop !== "own" &&
    prop !== "assistant" &&
    prop !== "hasTail" &&
    prop !== "pressing" &&
    prop !== "highlighted",
})<{
  own: boolean;
  assistant: boolean;
  hasTail: boolean;
  pressing: boolean;
  highlighted: boolean;
}>(({ theme, own, assistant, hasTail, pressing, highlighted }) => ({
  position: "relative",
  overflow: "visible",
  borderRadius: radiusTokens.chatBubble,
  padding: theme.spacing(2, 3.25),
  maxWidth: "100%",
  minWidth: 0,
  backgroundColor: own
    ? theme.palette.primary.main
    : assistant
      ? theme.palette.brand.aiBg
      : theme.palette.grey[200],
  color: own ? theme.palette.primary.contrastText : theme.palette.text.primary,
  boxShadow: highlighted
    ? `0 0 0 3px ${assistant ? theme.palette.secondary.light : theme.palette.brand.babyPink}`
    : "none",
  transform: pressing ? "scale(0.97)" : "scale(1)",
  transition:
    "transform 160ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 260ms ease",
  userSelect: "none",
  WebkitTouchCallout: "none",
  ...(hasTail
    ? {
        "&::after": {
          content: '""',
          position: "absolute",
          bottom: -2,
          width: 20,
          height: 20,
          backgroundColor: "inherit",
          pointerEvents: "none",
          clipPath: TAIL_PATH,
          ...(own ? { right: -6 } : { left: -6, transform: "scaleX(-1)" }),
        },
      }
    : {}),
}));

const getQuoteBaseStyles = (
  theme: Theme,
  own: boolean,
  assistantReply: boolean,
) => ({
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "stretch",
  gap: theme.spacing(0.25),
  width: "100%",
  maxWidth: "100%",
  minWidth: 0,
  overflow: "hidden",
  padding: theme.spacing(1.25, 2),
  marginBottom: theme.spacing(1.5),
  borderRadius: radiusTokens.sm,
  backgroundColor: own
    ? alpha(theme.palette.primary.contrastText, 0.16)
    : theme.palette.background.paper,
  borderLeft: `3px solid ${
    own
      ? alpha(theme.palette.primary.contrastText, 0.72)
      : assistantReply
        ? theme.palette.secondary.main
        : theme.palette.primary.main
  }`,
});

const QuoteBox = styled(Box, {
  shouldForwardProp: (prop) => prop !== "own" && prop !== "assistantReply",
})<{ own: boolean; assistantReply: boolean }>(
  ({ theme, own, assistantReply }) =>
    getQuoteBaseStyles(theme, own, assistantReply),
);

const QuoteButton = styled(Button, {
  shouldForwardProp: (prop) => prop !== "own" && prop !== "assistantReply",
})<{ own: boolean; assistantReply: boolean }>(
  ({ theme, own, assistantReply }) => ({
    ...getQuoteBaseStyles(theme, own, assistantReply),
    justifyContent: "flex-start",
    textAlign: "left",
    height: "auto",
    minHeight: "unset",
    whiteSpace: "normal",
    textTransform: "none",
    fontWeight: "inherit",
    "&:hover": {
      backgroundColor: own
        ? alpha(theme.palette.primary.contrastText, 0.24)
        : theme.palette.grey[50],
    },
    "&:active": {
      opacity: 0.86,
    },
  }),
);

const styles = generateSxStyle({
  quoteText: {
    display: "block",
    width: "100%",
    maxWidth: "100%",
    minWidth: 0,
  },
  quoteAuthorOwn: {
    color: (theme) => alpha(theme.palette.primary.contrastText, 0.92),
    fontWeight: 600,
  },
  quoteAuthorOther: {
    color: "text.primary",
    fontWeight: 600,
  },
  quoteBodyOwn: {
    color: (theme) => alpha(theme.palette.primary.contrastText, 0.8),
  },
  quoteBodyOther: {
    color: "text.secondary",
  },
  meta: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 1.5,
    mt: 2,
  },
  metaTimeOwn: {
    opacity: 0.82,
  },
  links: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
});
// #endregion
