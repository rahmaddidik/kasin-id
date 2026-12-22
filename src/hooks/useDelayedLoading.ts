import { useEffect, useRef, useState } from "react";

export interface UseDelayedLoadingOptions {
  delayMs?: number;
  minDurationMs?: number;
}

export const useDelayedLoading = (
  isLoading: boolean,
  options?: UseDelayedLoadingOptions,
): boolean => {
  const delayMs = options?.delayMs ?? 200;
  const minDurationMs = options?.minDurationMs ?? 450;
  const [showLoading, setShowLoading] = useState(isLoading && delayMs <= 0);
  const shownAtRef = useRef<number | null>(
    isLoading && delayMs <= 0 ? Date.now() : null,
  );

  useEffect(() => {
    if (isLoading) {
      if (showLoading) return;

      if (delayMs <= 0) {
        shownAtRef.current = Date.now();
        setShowLoading(true);
        return;
      }

      const showTimer = window.setTimeout(() => {
        shownAtRef.current = Date.now();
        setShowLoading(true);
      }, delayMs);

      return () => {
        window.clearTimeout(showTimer);
      };
    }

    if (!showLoading) {
      shownAtRef.current = null;
      return;
    }

    const elapsed =
      shownAtRef.current !== null ? Date.now() - shownAtRef.current : 0;
    const remaining = Math.max(0, minDurationMs - elapsed);

    if (remaining === 0) {
      shownAtRef.current = null;
      setShowLoading(false);
      return;
    }

    const hideTimer = window.setTimeout(() => {
      shownAtRef.current = null;
      setShowLoading(false);
    }, remaining);

    return () => {
      window.clearTimeout(hideTimer);
    };
  }, [delayMs, isLoading, minDurationMs, showLoading]);

  return showLoading;
};
