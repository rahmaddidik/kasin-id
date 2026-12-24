"use client";

import type { MouseEvent as ReactMouseEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

const DRAG_THRESHOLD_PX = 8;
const LEFT_MAX_PX = 56;
const LEFT_OPACITY_DISTANCE_PX = 36;
const RIGHT_MAX_PX = 72;
const RIGHT_REPLY_THRESHOLD_PX = 52;
const LONG_PRESS_DELAY_MS = 420;
const PRESS_FEEDBACK_DELAY_MS = 120;
const RELEASE_TRANSITION_MS = 280;
const ROW_RELEASE_TRANSITION_MS = 260;
const INTERACTIVE_SELECTOR = "a, button, [data-chat-interactive='true']";

type GestureMode = "idle" | "swipe-left" | "swipe-right" | "scroll-locked";

interface GestureSession {
  active: boolean;
  mode: GestureMode;
  startX: number;
  startY: number;
  lastX: number;
  pointerId: number | null;
  rowEl: HTMLElement | null;
  rowId: string | null;
  canReply: boolean;
  replyReady: boolean;
  hapticFired: boolean;
  bubbleId: string | null;
}

const createEmptySession = (): GestureSession => ({
  active: false,
  mode: "idle",
  startX: 0,
  startY: 0,
  lastX: 0,
  pointerId: null,
  rowEl: null,
  rowId: null,
  canReply: false,
  replyReady: false,
  hapticFired: false,
  bubbleId: null,
});

const rubberBand = (distance: number, max: number): number => {
  if (distance <= 0) return 0;
  return max * (1 - Math.exp(-distance / max));
};

export interface UseChatGesturesOptions {
  listEl: HTMLDivElement | null;
  disabled?: boolean;
  onReply: (messageId: string) => void;
  onLongPress: (messageId: string) => void;
}

export const useChatGestures = ({
  listEl,
  disabled = false,
  onReply,
  onLongPress,
}: UseChatGesturesOptions) => {
  const [pressingMessageId, setPressingMessageId] = useState<string | null>(
    null,
  );
  const sessionRef = useRef<GestureSession>(createEmptySession());
  const longPressTimerRef = useRef<number | null>(null);
  const pressFeedbackTimerRef = useRef<number | null>(null);
  const listReleaseTimerRef = useRef<number | null>(null);
  const rowReleaseTimersRef = useRef<Map<HTMLElement, number>>(new Map());
  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const onReplyRef = useRef(onReply);
  const onLongPressRef = useRef(onLongPress);

  onReplyRef.current = onReply;
  onLongPressRef.current = onLongPress;

  const clearLongPressTimers = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (pressFeedbackTimerRef.current !== null) {
      window.clearTimeout(pressFeedbackTimerRef.current);
      pressFeedbackTimerRef.current = null;
    }
    setPressingMessageId(null);
  }, []);

  const scheduleSuppressClick = useCallback(() => {
    suppressClickRef.current = true;
    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
    }
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressClickTimerRef.current = null;
    }, 250);
  }, []);

  const resetLeftReveal = useCallback(
    (animate: boolean) => {
      if (!listEl) return;
      if (listReleaseTimerRef.current !== null) {
        window.clearTimeout(listReleaseTimerRef.current);
        listReleaseTimerRef.current = null;
      }
      if (animate) {
        listEl.dataset.chatReleasing = "true";
        listReleaseTimerRef.current = window.setTimeout(() => {
          delete listEl.dataset.chatReleasing;
          listReleaseTimerRef.current = null;
        }, RELEASE_TRANSITION_MS);
      } else {
        delete listEl.dataset.chatReleasing;
      }
      listEl.style.setProperty("--chat-time-offset", "0px");
      listEl.style.setProperty("--chat-time-opacity", "0");
    },
    [listEl],
  );

  const resetRightReply = useCallback(
    (rowEl: HTMLElement | null, animate: boolean) => {
      if (!rowEl) return;
      const existingTimer = rowReleaseTimersRef.current.get(rowEl);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
        rowReleaseTimersRef.current.delete(rowEl);
      }
      delete rowEl.dataset.replyReady;
      if (animate) {
        rowEl.dataset.rowReleasing = "true";
        const timer = window.setTimeout(() => {
          delete rowEl.dataset.rowReleasing;
          rowReleaseTimersRef.current.delete(rowEl);
        }, ROW_RELEASE_TRANSITION_MS);
        rowReleaseTimersRef.current.set(rowEl, timer);
      } else {
        delete rowEl.dataset.rowReleasing;
      }
      rowEl.style.setProperty("--row-reply-offset", "0px");
      rowEl.style.setProperty("--row-reply-progress", "0");
    },
    [],
  );

  useEffect(() => {
    if (!disabled) return;
    clearLongPressTimers();
    const session = sessionRef.current;
    if (session.mode === "swipe-left") {
      resetLeftReveal(false);
    }
    if (session.mode === "swipe-right") {
      resetRightReply(session.rowEl, false);
    }
    sessionRef.current = createEmptySession();
  }, [clearLongPressTimers, disabled, resetLeftReveal, resetRightReply]);

  useEffect(() => {
    if (!listEl || disabled) return;

    const startGesture = (
      target: EventTarget | null,
      clientX: number,
      clientY: number,
      pointerId: number | null,
    ) => {
      const targetEl = target as HTMLElement | null;
      const isInteractive = Boolean(targetEl?.closest(INTERACTIVE_SELECTOR));
      const rowEl =
        (targetEl?.closest("[data-chat-row-id]") as HTMLElement | null) ?? null;
      const rowId = rowEl?.dataset.chatRowId ?? null;
      const isPending = rowEl?.dataset.chatPending === "true";
      const bubbleEl = !isInteractive
        ? (targetEl?.closest("[data-chat-bubble='true']") as HTMLElement | null)
        : null;
      const bubbleId = bubbleEl && !isPending ? (rowId ?? null) : null;

      clearLongPressTimers();
      sessionRef.current = {
        active: true,
        mode: "idle",
        startX: clientX,
        startY: clientY,
        lastX: clientX,
        pointerId,
        rowEl,
        rowId,
        canReply: Boolean(rowId && !isPending),
        replyReady: false,
        hapticFired: false,
        bubbleId,
      };

      if (bubbleId) {
        pressFeedbackTimerRef.current = window.setTimeout(() => {
          setPressingMessageId(bubbleId);
        }, PRESS_FEEDBACK_DELAY_MS);
        longPressTimerRef.current = window.setTimeout(() => {
          if (
            !sessionRef.current.active ||
            sessionRef.current.mode !== "idle"
          ) {
            return;
          }
          sessionRef.current.active = false;
          clearLongPressTimers();
          scheduleSuppressClick();
          navigator.vibrate?.(15);
          onLongPressRef.current(bubbleId);
        }, LONG_PRESS_DELAY_MS);
      }
    };

    const moveGesture = (
      clientX: number,
      clientY: number,
      preventDefault?: () => void,
    ) => {
      const session = sessionRef.current;
      if (!session.active) return;

      const deltaX = clientX - session.startX;
      const deltaY = clientY - session.startY;
      session.lastX = clientX;

      if (session.mode === "idle") {
        if (
          Math.abs(deltaX) < DRAG_THRESHOLD_PX &&
          Math.abs(deltaY) < DRAG_THRESHOLD_PX
        ) {
          return;
        }
        clearLongPressTimers();
        if (Math.abs(deltaY) >= Math.abs(deltaX)) {
          session.mode = "scroll-locked";
          return;
        }
        if (deltaX < 0) {
          session.mode = "swipe-left";
        } else if (deltaX > 0 && session.canReply && session.rowEl) {
          session.mode = "swipe-right";
        } else {
          session.mode = "scroll-locked";
          return;
        }
      }

      if (session.mode === "scroll-locked") return;

      preventDefault?.();

      if (session.mode === "swipe-left") {
        const distance = Math.max(0, -deltaX);
        const offset = rubberBand(distance, LEFT_MAX_PX);
        const opacity = Math.min(1, offset / LEFT_OPACITY_DISTANCE_PX);
        delete listEl.dataset.chatReleasing;
        listEl.style.setProperty(
          "--chat-time-offset",
          `${-offset.toFixed(1)}px`,
        );
        listEl.style.setProperty("--chat-time-opacity", opacity.toFixed(2));
        return;
      }

      if (session.mode === "swipe-right" && session.rowEl) {
        const distance = Math.max(0, deltaX);
        const offset = rubberBand(distance, RIGHT_MAX_PX);
        const progress = Math.min(1, offset / RIGHT_REPLY_THRESHOLD_PX);
        const ready = offset >= RIGHT_REPLY_THRESHOLD_PX;
        delete session.rowEl.dataset.rowReleasing;
        session.rowEl.style.setProperty(
          "--row-reply-offset",
          `${offset.toFixed(1)}px`,
        );
        session.rowEl.style.setProperty(
          "--row-reply-progress",
          progress.toFixed(2),
        );
        session.replyReady = ready;
        if (ready) {
          session.rowEl.dataset.replyReady = "true";
          if (!session.hapticFired) {
            session.hapticFired = true;
            navigator.vibrate?.(10);
          }
        } else {
          delete session.rowEl.dataset.replyReady;
        }
      }
    };

    const endGesture = (cancelled: boolean) => {
      const session = sessionRef.current;
      clearLongPressTimers();
      if (!session.active) return;

      const { mode, rowEl, rowId, replyReady } = session;
      sessionRef.current = createEmptySession();

      if (mode === "swipe-left") {
        scheduleSuppressClick();
        resetLeftReveal(true);
        return;
      }

      if (mode === "swipe-right") {
        scheduleSuppressClick();
        resetRightReply(rowEl, true);
        if (!cancelled && replyReady && rowId) {
          onReplyRef.current(rowId);
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        endGesture(true);
        return;
      }
      const touch = e.touches[0];
      startGesture(e.target, touch.clientX, touch.clientY, touch.identifier);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const session = sessionRef.current;
      if (!session.active || e.touches.length !== 1) return;
      const touch = e.touches[0];
      moveGesture(touch.clientX, touch.clientY, () => {
        if (e.cancelable) e.preventDefault();
      });
    };

    const handleTouchEnd = () => endGesture(false);
    const handleTouchCancel = () => endGesture(true);

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (e.button !== 0) return;
      startGesture(e.target, e.clientX, e.clientY, e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const session = sessionRef.current;
      if (!session.active || session.pointerId !== e.pointerId) return;
      moveGesture(e.clientX, e.clientY);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const session = sessionRef.current;
      if (!session.active || session.pointerId !== e.pointerId) return;
      endGesture(false);
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const session = sessionRef.current;
      if (!session.active || session.pointerId !== e.pointerId) return;
      endGesture(true);
    };

    const handleScroll = () => {
      clearLongPressTimers();
      if (sessionRef.current.mode === "idle") {
        sessionRef.current.mode = "scroll-locked";
      }
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (!suppressClickRef.current) return;
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    };

    listEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    listEl.addEventListener("touchmove", handleTouchMove, { passive: false });
    listEl.addEventListener("touchend", handleTouchEnd, { passive: true });
    listEl.addEventListener("touchcancel", handleTouchCancel, {
      passive: true,
    });
    listEl.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);
    listEl.addEventListener("scroll", handleScroll, { passive: true });
    listEl.addEventListener("click", handleClickCapture, true);

    return () => {
      clearLongPressTimers();
      listEl.removeEventListener("touchstart", handleTouchStart);
      listEl.removeEventListener("touchmove", handleTouchMove);
      listEl.removeEventListener("touchend", handleTouchEnd);
      listEl.removeEventListener("touchcancel", handleTouchCancel);
      listEl.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      listEl.removeEventListener("scroll", handleScroll);
      listEl.removeEventListener("click", handleClickCapture, true);
    };
  }, [
    clearLongPressTimers,
    disabled,
    listEl,
    resetLeftReveal,
    resetRightReply,
    scheduleSuppressClick,
  ]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
      if (pressFeedbackTimerRef.current !== null) {
        window.clearTimeout(pressFeedbackTimerRef.current);
      }
      if (listReleaseTimerRef.current !== null) {
        window.clearTimeout(listReleaseTimerRef.current);
      }
      for (const timer of rowReleaseTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      rowReleaseTimersRef.current.clear();
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
      }
    };
  }, []);

  const handleBubbleContextMenu = useCallback(
    (event: ReactMouseEvent<HTMLElement>, messageId: string) => {
      if (disabled) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest(INTERACTIVE_SELECTOR)) return;
      event.preventDefault();
      clearLongPressTimers();
      onLongPressRef.current(messageId);
    },
    [clearLongPressTimers, disabled],
  );

  return {
    pressingMessageId,
    handleBubbleContextMenu,
  };
};
