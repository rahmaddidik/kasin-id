"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

export interface UsePullToRefreshOptions {
  scrollRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  onRefresh: () => Promise<void>;
  threshold?: number;
  maxPull?: number;
}

export interface UsePullToRefreshResult {
  pullDistance: number;
  isPulling: boolean;
  isRefreshing: boolean;
  isReady: boolean;
  progress: number;
}

export const usePullToRefresh = ({
  scrollRef,
  enabled,
  onRefresh,
  threshold = 64,
  maxPull = 96,
}: UsePullToRefreshOptions): UsePullToRefreshResult => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const armedRef = useRef(false);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const refreshingRef = useRef(false);
  const onRefreshRef = useRef(onRefresh);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!enabled || !el) {
      armedRef.current = false;
      pullingRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
      setIsPulling(false);
      return;
    }

    const handleTouchStart = (event: TouchEvent) => {
      if (refreshingRef.current || event.touches.length !== 1) return;
      if (el.scrollTop > 0) {
        armedRef.current = false;
        return;
      }
      startXRef.current = event.touches[0].clientX;
      startYRef.current = event.touches[0].clientY;
      armedRef.current = true;
      pullingRef.current = false;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!armedRef.current || refreshingRef.current) return;
      if (event.touches.length !== 1) return;

      const deltaX = event.touches[0].clientX - startXRef.current;
      const deltaY = event.touches[0].clientY - startYRef.current;

      if (
        el.scrollTop > 0 ||
        deltaY <= 0 ||
        (!pullingRef.current && Math.abs(deltaX) > Math.abs(deltaY))
      ) {
        armedRef.current = false;
        pullingRef.current = false;
        if (pullDistanceRef.current !== 0) {
          pullDistanceRef.current = 0;
          setPullDistance(0);
          setIsPulling(false);
        }
        return;
      }

      if (deltaY > 8) {
        pullingRef.current = true;
        if (event.cancelable) {
          event.preventDefault();
        }
        const damped = Math.min(
          maxPull,
          Math.round((deltaY - 8) * 0.48 * (1 / (1 + deltaY / 260))),
        );
        pullDistanceRef.current = damped;
        setPullDistance(damped);
        setIsPulling(true);
      }
    };

    const finishPull = async () => {
      if (!armedRef.current && !pullingRef.current) return;
      armedRef.current = false;
      pullingRef.current = false;

      if (pullDistanceRef.current >= threshold && !refreshingRef.current) {
        refreshingRef.current = true;
        setIsPulling(false);
        setIsRefreshing(true);
        pullDistanceRef.current = 56;
        setPullDistance(56);

        try {
          await Promise.all([
            onRefreshRef.current(),
            new Promise<void>((resolve) => {
              window.setTimeout(resolve, 550);
            }),
          ]);
        } finally {
          refreshingRef.current = false;
          pullDistanceRef.current = 0;
          setIsRefreshing(false);
          setPullDistance(0);
        }
        return;
      }

      pullDistanceRef.current = 0;
      setIsPulling(false);
      setPullDistance(0);
    };

    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", finishPull, { passive: true });
    el.addEventListener("touchcancel", finishPull, { passive: true });

    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", finishPull);
      el.removeEventListener("touchcancel", finishPull);
    };
  }, [enabled, maxPull, scrollRef, threshold]);

  return {
    pullDistance,
    isPulling,
    isRefreshing,
    isReady: pullDistance >= threshold,
    progress: Math.min(pullDistance / threshold, 1),
  };
};
