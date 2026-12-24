"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";
import { LoadingSpinner } from "@/components/atoms/LoadingSpinner";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface LoadingContentGateProps {
  isLoading: boolean;
  skeleton?: ReactNode;
  label?: string;
  subtitle?: string;
  chipLabel?: string;
  compact?: boolean;
  delayMs?: number;
  minDurationMs?: number;
  children: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const LoadingContentGate = ({
  isLoading,
  skeleton,
  label,
  subtitle,
  chipLabel,
  compact = false,
  delayMs,
  minDurationMs,
  children,
}: LoadingContentGateProps) => {
  const effectiveDelayMs = delayMs ?? (skeleton ? 0 : 200);
  const effectiveMinDurationMs = minDurationMs ?? (skeleton ? 180 : 200);
  const showLoading = useDelayedLoading(isLoading, {
    delayMs: effectiveDelayMs,
    minDurationMs: effectiveMinDurationMs,
  });
  const [didShowLoading, setDidShowLoading] = useState(false);

  useEffect(() => {
    if (showLoading) {
      setDidShowLoading(true);
    }
  }, [showLoading]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      {showLoading ? (
        skeleton ? (
          <Box
            key="loading"
            role="status"
            aria-busy="true"
            aria-label={label ?? "Memuat konten"}
            component={motion.div}
            initial={{ opacity: 0.7 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
            sx={styles.skeletonStage}
          >
            {skeleton}
          </Box>
        ) : (
          <Box
            key="loading"
            component={motion.div}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
            sx={styles.stage}
          >
            <LoadingSpinner
              delayMs={0}
              label={label}
              subtitle={subtitle}
              chipLabel={chipLabel}
              compact={compact}
            />
          </Box>
        )
      ) : isLoading ? (
        <Box key="pending" sx={styles.pending} aria-busy="true" />
      ) : (
        <Box
          key="content"
          component={motion.div}
          initial={
            didShowLoading
              ? skeleton
                ? { opacity: 0 }
                : { opacity: 0, y: 12 }
              : false
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          sx={styles.content}
        >
          {children}
        </Box>
      )}
    </AnimatePresence>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  stage: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
  },
  skeletonStage: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
  pending: {
    flex: 1,
    minHeight: 160,
  },
  content: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: 4,
  },
});
// #endregion
