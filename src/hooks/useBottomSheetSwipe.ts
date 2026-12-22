"use client";

import {
  type MouseEventHandler,
  type PointerEventHandler,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from "react";

const DRAG_START_THRESHOLD = 6;
const CLOSE_VELOCITY_THRESHOLD = 0.45;
const MIN_FLICK_DISTANCE = 24;
const MIN_CLOSE_DISTANCE = 72;
const MAX_CLOSE_DISTANCE = 120;
const CLOSE_HEIGHT_RATIO = 0.25;
const VELOCITY_STALE_MS = 120;
const SNAP_BACK_TRANSITION = "transform 220ms cubic-bezier(0, 0, 0.2, 1)";
const INTERACTIVE_SELECTOR = "button, a, input, select, textarea";

export interface UseBottomSheetSwipeOptions {
  open: boolean;
  onClose: () => void;
  paperRef: RefObject<HTMLDivElement | null>;
  bodyEl: HTMLDivElement | null;
}

interface DragSession {
  active: boolean;
  dragging: boolean;
  pointerId: number | null;
  startX: number;
  startY: number;
  lastY: number;
  lastTime: number;
  velocityY: number;
}

const createEmptySession = (): DragSession => ({
  active: false,
  dragging: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  lastY: 0,
  lastTime: 0,
  velocityY: 0,
});

const updateVelocity = (session: DragSession, nextY: number) => {
  const now = performance.now();
  const dt = now - session.lastTime;
  if (dt > 0) {
    const instantVelocity = (nextY - session.lastY) / dt;
    session.velocityY = 0.6 * instantVelocity + 0.4 * session.velocityY;
  }
  session.lastY = nextY;
  session.lastTime = now;
};

export const useBottomSheetSwipe = ({
  open,
  onClose,
  paperRef,
  bodyEl,
}: UseBottomSheetSwipeOptions) => {
  const pointerSessionRef = useRef<DragSession>(createEmptySession());
  const touchSessionRef = useRef<DragSession>(createEmptySession());
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const clearSuppressTimer = useCallback(() => {
    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
      suppressTimerRef.current = null;
    }
  }, []);

  const scheduleSuppressClickReset = useCallback(() => {
    suppressClickRef.current = true;
    clearSuppressTimer();
    suppressTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressTimerRef.current = null;
    }, 100);
  }, [clearSuppressTimer]);

  const applyDragTransform = useCallback(
    (offsetY: number) => {
      const paper = paperRef.current;
      if (!paper) return;
      paper.style.transition = "none";
      paper.style.transform = `translate(0px, ${Math.max(0, offsetY)}px)`;
    },
    [paperRef],
  );

  const snapBack = useCallback(() => {
    const paper = paperRef.current;
    if (!paper) return;
    paper.style.transition = SNAP_BACK_TRANSITION;
    paper.style.transform = "none";
  }, [paperRef]);

  const finishDrag = useCallback(
    (session: DragSession, currentY: number, cancelled: boolean) => {
      const wasDragging = session.dragging;
      const deltaY = Math.max(0, currentY - session.startY);
      const releaseTime = performance.now();
      const velocityY =
        releaseTime - session.lastTime > VELOCITY_STALE_MS
          ? 0
          : session.velocityY;

      session.active = false;
      session.dragging = false;
      session.pointerId = null;

      if (!wasDragging) return;

      const paperHeight = paperRef.current?.getBoundingClientRect().height ?? 0;
      const distanceThreshold = Math.min(
        MAX_CLOSE_DISTANCE,
        Math.max(MIN_CLOSE_DISTANCE, paperHeight * CLOSE_HEIGHT_RATIO),
      );
      const shouldClose =
        !cancelled &&
        (deltaY >= distanceThreshold ||
          (velocityY >= CLOSE_VELOCITY_THRESHOLD &&
            deltaY >= MIN_FLICK_DISTANCE));

      scheduleSuppressClickReset();

      if (shouldClose) {
        if (paperRef.current) {
          paperRef.current.style.transform = `translate(0px, ${deltaY}px)`;
        }
        onCloseRef.current();
        return;
      }

      snapBack();
    },
    [paperRef, scheduleSuppressClickReset, snapBack],
  );

  useEffect(() => {
    if (!open) {
      pointerSessionRef.current = createEmptySession();
      touchSessionRef.current = createEmptySession();
      suppressClickRef.current = false;
      clearSuppressTimer();
    }
  }, [open, clearSuppressTimer]);

  useEffect(() => {
    return () => {
      clearSuppressTimer();
    };
  }, [clearSuppressTimer]);

  const startPointerDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, ignoreInteractiveTargets: boolean) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (
        ignoreInteractiveTargets &&
        (e.target as HTMLElement | null)?.closest(INTERACTIVE_SELECTOR)
      ) {
        return;
      }

      const now = performance.now();
      pointerSessionRef.current = {
        active: true,
        dragging: false,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        lastTime: now,
        velocityY: 0,
      };
    },
    [],
  );

  const movePointerDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const session = pointerSessionRef.current;
      if (!session.active || session.pointerId !== e.pointerId) return;

      const deltaX = e.clientX - session.startX;
      const deltaY = e.clientY - session.startY;

      if (!session.dragging) {
        if (
          deltaY >= DRAG_START_THRESHOLD &&
          Math.abs(deltaY) >= Math.abs(deltaX)
        ) {
          session.dragging = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            return;
          }
        } else {
          return;
        }
      }

      updateVelocity(session, e.clientY);
      applyDragTransform(deltaY);
    },
    [applyDragTransform],
  );

  const endPointerDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, cancelled: boolean) => {
      const session = pointerSessionRef.current;
      if (!session.active || session.pointerId !== e.pointerId) return;

      if (session.dragging) {
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          return;
        }
      }

      finishDrag(session, e.clientY, cancelled);
    },
    [finishDrag],
  );

  const handleGrabberClick: MouseEventHandler<HTMLButtonElement> =
    useCallback(() => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false;
        clearSuppressTimer();
        return;
      }
      onCloseRef.current();
    }, [clearSuppressTimer]);

  const handleGrabberPointerDown: PointerEventHandler<HTMLButtonElement> =
    useCallback((e) => startPointerDrag(e, false), [startPointerDrag]);

  const handleGrabberPointerMove: PointerEventHandler<HTMLButtonElement> =
    useCallback((e) => movePointerDrag(e), [movePointerDrag]);

  const handleGrabberPointerUp: PointerEventHandler<HTMLButtonElement> =
    useCallback((e) => endPointerDrag(e, false), [endPointerDrag]);

  const handleGrabberPointerCancel: PointerEventHandler<HTMLButtonElement> =
    useCallback((e) => endPointerDrag(e, true), [endPointerDrag]);

  const handleHeaderPointerDown: PointerEventHandler<HTMLDivElement> =
    useCallback((e) => startPointerDrag(e, true), [startPointerDrag]);

  const handleHeaderPointerMove: PointerEventHandler<HTMLDivElement> =
    useCallback((e) => movePointerDrag(e), [movePointerDrag]);

  const handleHeaderPointerUp: PointerEventHandler<HTMLDivElement> =
    useCallback((e) => endPointerDrag(e, false), [endPointerDrag]);

  const handleHeaderPointerCancel: PointerEventHandler<HTMLDivElement> =
    useCallback((e) => endPointerDrag(e, true), [endPointerDrag]);

  useEffect(() => {
    if (!open || !bodyEl) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || bodyEl.scrollTop > 0) {
        touchSessionRef.current = createEmptySession();
        return;
      }
      if ((e.target as HTMLElement | null)?.closest(INTERACTIVE_SELECTOR)) {
        touchSessionRef.current = createEmptySession();
        return;
      }

      const touch = e.touches[0];
      const now = performance.now();
      touchSessionRef.current = {
        active: true,
        dragging: false,
        pointerId: touch.identifier,
        startX: touch.clientX,
        startY: touch.clientY,
        lastY: touch.clientY,
        lastTime: now,
        velocityY: 0,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      const session = touchSessionRef.current;
      if (!session.active || e.touches.length !== 1) return;

      const touch = e.touches[0];
      const deltaX = touch.clientX - session.startX;
      const deltaY = touch.clientY - session.startY;

      if (!session.dragging) {
        if (
          bodyEl.scrollTop > 0 ||
          deltaY < -4 ||
          (Math.abs(deltaX) > DRAG_START_THRESHOLD &&
            Math.abs(deltaX) > Math.abs(deltaY))
        ) {
          session.active = false;
          return;
        }
        if (
          deltaY >= DRAG_START_THRESHOLD &&
          Math.abs(deltaY) > Math.abs(deltaX)
        ) {
          session.dragging = true;
        } else {
          return;
        }
      }

      if (e.cancelable) {
        e.preventDefault();
      }
      updateVelocity(session, touch.clientY);
      applyDragTransform(deltaY);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      const session = touchSessionRef.current;
      if (!session.active) return;
      const touch = e.changedTouches[0];
      const endY = touch ? touch.clientY : session.lastY;
      finishDrag(session, endY, false);
    };

    const handleTouchCancel = (e: TouchEvent) => {
      const session = touchSessionRef.current;
      if (!session.active) return;
      const touch = e.changedTouches[0];
      const endY = touch ? touch.clientY : session.lastY;
      finishDrag(session, endY, true);
    };

    bodyEl.addEventListener("touchstart", handleTouchStart, { passive: true });
    bodyEl.addEventListener("touchmove", handleTouchMove, { passive: false });
    bodyEl.addEventListener("touchend", handleTouchEnd, { passive: true });
    bodyEl.addEventListener("touchcancel", handleTouchCancel, {
      passive: true,
    });

    return () => {
      bodyEl.removeEventListener("touchstart", handleTouchStart);
      bodyEl.removeEventListener("touchmove", handleTouchMove);
      bodyEl.removeEventListener("touchend", handleTouchEnd);
      bodyEl.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [open, bodyEl, applyDragTransform, finishDrag]);

  return {
    grabberProps: {
      onClick: handleGrabberClick,
      onPointerDown: handleGrabberPointerDown,
      onPointerMove: handleGrabberPointerMove,
      onPointerUp: handleGrabberPointerUp,
      onPointerCancel: handleGrabberPointerCancel,
    },
    headerProps: {
      onPointerDown: handleHeaderPointerDown,
      onPointerMove: handleHeaderPointerMove,
      onPointerUp: handleHeaderPointerUp,
      onPointerCancel: handleHeaderPointerCancel,
    },
  };
};
