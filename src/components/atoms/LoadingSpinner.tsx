"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { House } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useId, useState } from "react";
import {
  brandColors,
  elevationTokens,
  gradientTokens,
  radiusTokens,
} from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface LoadingSpinnerProps {
  label?: string;
  subtitle?: string;
  chipLabel?: string;
  compact?: boolean;
  delayMs?: number;
}

const STATUS_CHIPS = [
  "Menghubungkan data terbaru · Kasin.ID",
  "Menyinkronkan saldo & budget keluarga · Kasin.ID",
  "Kasin.ID siap membantu pencatatanmu",
] as const;

const ORB_PINK_ANIMATE = {
  x: [0, -14, 6, 0],
  y: [0, 12, -8, 0],
  scale: [1, 1.08, 0.96, 1],
};

const ORB_LAVENDER_ANIMATE = {
  x: [0, 16, -8, 0],
  y: [0, -14, 8, 0],
  scale: [1, 1.1, 0.95, 1],
};

const ORB_CENTER_ANIMATE = {
  scale: [0.94, 1.08, 0.94],
  opacity: [0.55, 0.85, 0.55],
};

const PULSE_OUTER_ANIMATE = {
  scale: [0.94, 1.08, 0.94],
  opacity: [0.45, 0.78, 0.45],
};

const PULSE_MIDDLE_ANIMATE = {
  scale: [0.96, 1.06, 0.96],
  opacity: [0.35, 0.65, 0.35],
};

const CORE_MARK_ANIMATE = {
  y: [0, -3.5, 0],
};

const PROGRESS_ANIMATE = {
  x: ["-100%", "42%", "235%"],
  width: ["34%", "54%", "34%"],
};
// #endregion

// #region MAIN RENDER
export const LoadingSpinner = ({
  label = "Menyiapkan halaman...",
  subtitle = "Menyinkronkan ringkasan cashflow & catatan keluarga",
  chipLabel,
  compact = false,
  delayMs = 200,
}: LoadingSpinnerProps) => {
  const gradientId = useId();
  const [visible, setVisible] = useState(delayMs <= 0);
  const [chipIndex, setChipIndex] = useState(0);
  const [rippleKey, setRippleKey] = useState(0);

  useEffect(() => {
    if (delayMs <= 0) {
      setVisible(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  useEffect(() => {
    if (chipLabel) return;
    const timer = window.setInterval(() => {
      setChipIndex((prev) => (prev + 1) % STATUS_CHIPS.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [chipLabel]);

  const handleInteract = useCallback(() => {
    setRippleKey((prev) => prev + 1);
    if (!chipLabel) {
      setChipIndex((prev) => (prev + 1) % STATUS_CHIPS.length);
    }
  }, [chipLabel]);

  const activeChipText = chipLabel ?? STATUS_CHIPS[chipIndex];

  if (!visible) {
    return null;
  }

  return (
    <Box
      role="status"
      aria-live="polite"
      sx={[styles.root, compact ? styles.rootCompact : styles.rootFull]}
    >
      <Box
        component={motion.div}
        aria-hidden="true"
        animate={ORB_PINK_ANIMATE}
        transition={{
          duration: 7.5,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
        sx={styles.ambientOrbPink}
      />
      <Box
        component={motion.div}
        aria-hidden="true"
        animate={ORB_LAVENDER_ANIMATE}
        transition={{
          duration: 8.5,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
        sx={styles.ambientOrbLavender}
      />
      <Box
        component={motion.div}
        aria-hidden="true"
        animate={ORB_CENTER_ANIMATE}
        transition={{
          duration: 3.6,
          repeat: Number.POSITIVE_INFINITY,
          ease: "easeInOut",
        }}
        sx={styles.ambientOrbCenter}
      />

      <Box
        component={motion.div}
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        sx={styles.centerStage}
      >
        <Box sx={styles.emblemWrap}>
          <Box
            component={motion.div}
            aria-hidden="true"
            animate={PULSE_OUTER_ANIMATE}
            transition={{
              duration: 2.8,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
            sx={styles.pulseRingOuter}
          />
          <Box
            component={motion.div}
            aria-hidden="true"
            animate={PULSE_MIDDLE_ANIMATE}
            transition={{
              duration: 2.8,
              delay: 0.45,
              repeat: Number.POSITIVE_INFINITY,
              ease: "easeInOut",
            }}
            sx={styles.pulseRingMiddle}
          />

          <AnimatePresence>
            {rippleKey > 0 && (
              <Box
                key={rippleKey}
                component={motion.div}
                aria-hidden="true"
                initial={{ scale: 0.72, opacity: 0.75 }}
                animate={{ scale: 1.42, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                sx={styles.tapRipple}
              />
            )}
          </AnimatePresence>

          <Box sx={styles.orbitalRingWrap} aria-hidden="true">
            <svg
              width={92}
              height={92}
              viewBox="0 0 92 92"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx={46}
                cy={46}
                r={44}
                stroke={brandColors.pinkSoft}
                strokeWidth={3}
              />
            </svg>
            <Box
              component={motion.div}
              animate={{ rotate: 360 }}
              transition={{
                duration: 1.85,
                repeat: Number.POSITIVE_INFINITY,
                ease: "linear",
              }}
              sx={styles.orbitalSpinner}
            >
              <svg
                width={92}
                height={92}
                viewBox="0 0 92 92"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={gradientId}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor={brandColors.primaryGradientStart}
                    />
                    <stop offset="55%" stopColor={brandColors.primaryMain} />
                    <stop offset="100%" stopColor={brandColors.secondaryMain} />
                  </linearGradient>
                </defs>
                <motion.circle
                  cx={46}
                  cy={46}
                  r={44}
                  stroke={`url(#${gradientId})`}
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  fill="none"
                  initial={{ pathLength: 0.24 }}
                  animate={{ pathLength: [0.24, 0.45, 0.24] }}
                  transition={{
                    duration: 2.2,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "easeInOut",
                  }}
                />
              </svg>
              <Box
                component={motion.div}
                animate={{ scale: [0.85, 1.22, 0.85] }}
                transition={{
                  duration: 1.4,
                  repeat: Number.POSITIVE_INFINITY,
                  ease: "easeInOut",
                }}
                sx={styles.orbitSparkDot}
              />
            </Box>
          </Box>

          <Box
            component={motion.button}
            type="button"
            aria-label="Animasi logo Kasin.ID"
            onClick={handleInteract}
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            animate={CORE_MARK_ANIMATE}
            transition={{
              y: {
                duration: 2.6,
                repeat: Number.POSITIVE_INFINITY,
                ease: "easeInOut",
              },
              scale: { type: "spring", stiffness: 460, damping: 18 },
            }}
            sx={styles.coreMark}
          >
            <House size={28} strokeWidth={2.2} />
          </Box>
        </Box>

        <Box sx={styles.copyStack}>
          <Typography variant="h5" color="text.primary" sx={styles.title}>
            {label}
          </Typography>
          {subtitle && (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={styles.subtitle}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        <Box sx={styles.progressTrack} aria-hidden="true">
          <Box
            component={motion.div}
            animate={PROGRESS_ANIMATE}
            transition={{
              duration: 1.75,
              repeat: Number.POSITIVE_INFINITY,
              ease: [0.45, 0.05, 0.55, 0.95],
            }}
            sx={styles.progressPill}
          />
        </Box>

        <Box
          component={motion.button}
          type="button"
          onClick={handleInteract}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          sx={styles.contextChip}
        >
          <Box sx={styles.sonarWrap} aria-hidden="true">
            <Box
              component={motion.span}
              animate={{ scale: [1, 2.5], opacity: [0.65, 0] }}
              transition={{
                duration: 1.6,
                repeat: Number.POSITIVE_INFINITY,
                ease: "easeOut",
              }}
              sx={styles.sonarRing}
            />
            <Box sx={styles.sonarDot} />
          </Box>
          <AnimatePresence mode="wait">
            <Box
              key={activeChipText}
              component={motion.span}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              sx={styles.chipTextWrap}
            >
              <Typography
                variant="caption"
                color="brand.aiText"
                sx={styles.chipText}
              >
                {activeChipText}
              </Typography>
            </Box>
          </AnimatePresence>
        </Box>
      </Box>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    position: "relative",
    overflow: "hidden",
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    mx: -4,
    px: 4,
  },
  rootFull: {
    minHeight: "min(62dvh, 480px)",
    py: 6,
  },
  rootCompact: {
    minHeight: 320,
    py: 4,
  },
  ambientOrbPink: {
    position: "absolute",
    top: -36,
    right: -36,
    width: 240,
    height: 240,
    borderRadius: `${radiusTokens.pill}px`,
    background: gradientTokens.ambientPinkGlow,
    pointerEvents: "none",
  },
  ambientOrbLavender: {
    position: "absolute",
    bottom: -40,
    left: -56,
    width: 220,
    height: 220,
    borderRadius: `${radiusTokens.pill}px`,
    background: gradientTokens.ambientLavenderGlow,
    pointerEvents: "none",
  },
  ambientOrbCenter: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: `${radiusTokens.pill}px`,
    background: gradientTokens.ambientPinkGlow,
    pointerEvents: "none",
  },
  centerStage: {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    textAlign: "center",
    maxWidth: 320,
  },
  emblemWrap: {
    position: "relative",
    width: 144,
    height: 144,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  pulseRingOuter: {
    position: "absolute",
    inset: 0,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.pinkWash",
    border: "1px solid",
    borderColor: "brand.pinkSoft",
    pointerEvents: "none",
  },
  pulseRingMiddle: {
    position: "absolute",
    inset: 15,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.pinkSoft",
    border: "1px solid",
    borderColor: "brand.babyPink",
    pointerEvents: "none",
  },
  tapRipple: {
    position: "absolute",
    inset: 22,
    borderRadius: `${radiusTokens.pill}px`,
    border: "2px solid",
    borderColor: "brand.pink",
    pointerEvents: "none",
  },
  orbitalRingWrap: {
    position: "absolute",
    inset: 26,
    width: 92,
    height: 92,
    pointerEvents: "none",
  },
  orbitalSpinner: {
    position: "absolute",
    inset: 0,
    width: 92,
    height: 92,
  },
  orbitSparkDot: {
    position: "absolute",
    top: -2.5,
    left: "50%",
    ml: "-4.5px",
    width: 9,
    height: 9,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "secondary.main",
    border: "2px solid",
    borderColor: "background.paper",
    boxShadow: elevationTokens.sparkDotGlow,
  },
  coreMark: {
    position: "relative",
    zIndex: 2,
    width: 64,
    height: 64,
    borderRadius: "20px",
    background: brandColors.primaryGradient,
    color: "primary.contrastText",
    border: "2px solid",
    borderColor: "background.paper",
    boxShadow: elevationTokens.loadingMarkGlow,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    cursor: "pointer",
    p: 0,
    outline: "none",
    "&:focus-visible": {
      outline: "2px solid",
      outlineColor: "primary.main",
      outlineOffset: 4,
    },
  },
  copyStack: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1,
  },
  title: {
    fontWeight: 600,
  },
  subtitle: {
    maxWidth: 244,
    lineHeight: 1.5,
  },
  progressTrack: {
    position: "relative",
    width: 128,
    height: 6,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.pinkSoft",
    overflow: "hidden",
  },
  progressPill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    background: gradientTokens.fluidProgress,
  },
  contextChip: {
    display: "inline-flex",
    alignItems: "center",
    gap: 1.5,
    px: 3,
    py: 1.25,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.aiBg",
    border: "1px solid",
    borderColor: "brand.aiBorder",
    cursor: "pointer",
    outline: "none",
    "&:focus-visible": {
      outline: "2px solid",
      outlineColor: "secondary.main",
      outlineOffset: 2,
    },
  },
  sonarWrap: {
    position: "relative",
    width: 8,
    height: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  sonarRing: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "secondary.main",
  },
  sonarDot: {
    position: "relative",
    width: 6,
    height: 6,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "secondary.main",
  },
  chipTextWrap: {
    display: "inline-flex",
    alignItems: "center",
  },
  chipText: {
    fontWeight: 500,
  },
});
// #endregion
