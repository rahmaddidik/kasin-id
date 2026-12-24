"use client";

import type { RefObject } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatRoom } from "@/schemas/chat.schema";

const HIGHLIGHT_DURATION_MS = 1600;
const MAX_OLDER_PAGES_TO_LOAD = 5;

export interface UseChatJumpToMessageOptions {
  listRef: RefObject<HTMLDivElement | null>;
  messages: ChatRoom["messages"];
  hasNextPage: boolean;
  fetchNextPage: () => Promise<{
    data?: { pages: Array<{ messages: ChatRoom["messages"] }> };
  }>;
  onBeforeJump?: () => void;
  onNotFound?: () => void;
}

export const useChatJumpToMessage = ({
  listRef,
  messages,
  hasNextPage,
  fetchNextPage,
  onBeforeJump,
  onNotFound,
}: UseChatJumpToMessageOptions) => {
  const [highlightedMessageId, setHighlightedMessageId] = useState<
    string | null
  >(null);
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const searchingRef = useRef(false);
  const onBeforeJumpRef = useRef(onBeforeJump);
  const onNotFoundRef = useRef(onNotFound);

  onBeforeJumpRef.current = onBeforeJump;
  onNotFoundRef.current = onNotFound;

  const clearHighlightTimer = useCallback(() => {
    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = null;
    }
  }, []);

  const triggerHighlight = useCallback(
    (targetId: string) => {
      clearHighlightTimer();
      setHighlightedMessageId((prev) => {
        if (prev === targetId) {
          window.requestAnimationFrame(() => {
            setHighlightedMessageId(targetId);
          });
          return null;
        }
        return targetId;
      });
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedMessageId(null);
        highlightTimerRef.current = null;
      }, HIGHLIGHT_DURATION_MS);
    },
    [clearHighlightTimer],
  );

  const scrollAndHighlight = useCallback(
    (targetId: string): boolean => {
      const listEl = listRef.current;
      if (!listEl) return false;
      const escapedId =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(targetId)
          : targetId.replace(/["\\]/g, "\\$&");
      const rowEl = listEl.querySelector<HTMLElement>(
        `[data-chat-row-id="${escapedId}"]`,
      );
      if (!rowEl) return false;
      onBeforeJumpRef.current?.();
      rowEl.scrollIntoView({ behavior: "smooth", block: "center" });
      triggerHighlight(targetId);
      return true;
    },
    [listRef, triggerHighlight],
  );

  useEffect(() => {
    if (!pendingTargetId) return;
    if (!messages.some((msg) => msg.id === pendingTargetId)) return;
    const targetId = pendingTargetId;
    setPendingTargetId(null);
    window.requestAnimationFrame(() => {
      scrollAndHighlight(targetId);
    });
  }, [messages, pendingTargetId, scrollAndHighlight]);

  useEffect(() => () => clearHighlightTimer(), [clearHighlightTimer]);

  const jumpToMessage = useCallback(
    async (targetId: string) => {
      if (scrollAndHighlight(targetId)) return;
      if (!hasNextPage) {
        onNotFoundRef.current?.();
        return;
      }
      if (searchingRef.current) return;
      searchingRef.current = true;
      onBeforeJumpRef.current?.();
      try {
        for (let page = 0; page < MAX_OLDER_PAGES_TO_LOAD; page += 1) {
          const result = await fetchNextPage();
          const pages = result.data?.pages ?? [];
          if (
            pages.some((p) => p.messages.some((msg) => msg.id === targetId))
          ) {
            setPendingTargetId(targetId);
            return;
          }
          const lastPage = pages[pages.length - 1] as
            | { hasOlder?: boolean }
            | undefined;
          if (lastPage && lastPage.hasOlder === false) {
            break;
          }
        }
        onNotFoundRef.current?.();
      } finally {
        searchingRef.current = false;
      }
    },
    [fetchNextPage, hasNextPage, scrollAndHighlight],
  );

  return {
    highlightedMessageId,
    jumpToMessage,
  };
};
