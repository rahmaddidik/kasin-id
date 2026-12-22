"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import { House, Landmark, PieChart, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  brandColors,
  elevationTokens,
  gradientTokens,
  radiusTokens,
} from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface SplashScreenViewProps {
  targetPath?: string;
  children?: ReactNode;
}

export interface SplashScreenTargetProps {
  targetPath: string;
}
// #endregion

// #region MAIN RENDER
const SPLASH_MIN_DURATION_MS = 1350;

const SplashTargetContext = createContext<((path: string) => void) | null>(
  null,
);

export const SplashScreenTarget = ({ targetPath }: SplashScreenTargetProps) => {
  const registerTarget = useContext(SplashTargetContext);

  useEffect(() => {
    registerTarget?.(targetPath);
  }, [registerTarget, targetPath]);

  return null;
};

export const SplashScreenView = ({
  targetPath: initialTargetPath,
  children,
}: SplashScreenViewProps) => {
  const router = useRouter();
  const [resolvedTargetPath, setResolvedTargetPath] = useState<string | null>(
    initialTargetPath ?? null,
  );
  const [progress, setProgress] = useState(32);
  const hasNavigatedRef = useRef(false);
  const tapRequestedRef = useRef(false);
  const mountedAtRef = useRef(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const targetPath = initialTargetPath ?? resolvedTargetPath;

  const navigateNow = useCallback(() => {
    if (!targetPath) {
      tapRequestedRef.current = true;
      return;
    }

    if (hasNavigatedRef.current) {
      window.location.replace(targetPath);
      return;
    }

    hasNavigatedRef.current = true;
    router.replace(targetPath);
    fallbackTimerRef.current = window.setTimeout(() => {
      if (window.location.pathname === "/") {
        window.location.replace(targetPath);
      }
    }, 600);
  }, [router, targetPath]);

  useEffect(() => {
    mountedAtRef.current = Date.now();

    const rafId = requestAnimationFrame(() => {
      setProgress(100);
    });
    const progressTimerId = window.setTimeout(() => {
      setProgress(100);
    }, 50);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(progressTimerId);
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!targetPath) {
      return;
    }

    router.prefetch(targetPath);

    const elapsed =
      mountedAtRef.current > 0 ? Date.now() - mountedAtRef.current : 0;
    const remaining = tapRequestedRef.current
      ? 0
      : Math.max(0, SPLASH_MIN_DURATION_MS - elapsed);
    const timerId = window.setTimeout(navigateNow, remaining);

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        hasNavigatedRef.current = false;
        window.location.replace(targetPath);
      }
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        mountedAtRef.current > 0 &&
        Date.now() - mountedAtRef.current >= SPLASH_MIN_DURATION_MS
      ) {
        navigateNow();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("pageshow", handlePageShow);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [navigateNow, router, targetPath]);

  const handleTap = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    navigateNow();
  };

  return (
    <SplashTargetContext.Provider value={setResolvedTargetPath}>
      <Box
        component="a"
        href={targetPath ?? undefined}
        onClick={handleTap}
        sx={styles.root}
      >
        <Box sx={styles.ambientGlow} />

        <Box sx={styles.centerStage}>
          <Box sx={styles.logoHalo}>
            <Box sx={styles.logoSquare}>
              <House size={34} strokeWidth={2.2} />
              <Box sx={styles.sparkleBadge}>
                <Sparkles size={13} strokeWidth={2.2} />
              </Box>
            </Box>
          </Box>

          <Box sx={styles.titleBlock}>
            <Typography variant="h1">Kasin.ID</Typography>
            <Typography variant="subtitle1" color="primary.main">
              Rumah Tangga · Cashflow &amp; AI
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={styles.tagline}
            >
              Catat mudah dengan AI, pantau cashflow &amp; semua aset keluarga
              dalam satu genggaman.
            </Typography>
          </Box>

          <Box sx={styles.chipRow}>
            <Chip
              variant="outlined"
              size="small"
              icon={<Sparkles size={14} />}
              label="AI Voice & Scan"
              sx={[styles.featureChip, styles.chipPurple]}
            />
            <Chip
              variant="outlined"
              size="small"
              icon={<PieChart size={14} />}
              label="Budget Pintar"
              sx={[styles.featureChip, styles.chipPink]}
            />
            <Chip
              variant="outlined"
              size="small"
              icon={<Landmark size={14} />}
              label="Multi-Aset"
              sx={[styles.featureChip, styles.chipRose]}
            />
          </Box>
        </Box>

        <Box sx={styles.footer}>
          <Box sx={styles.progressTrack}>
            <Box
              sx={{
                ...styles.progressFill,
                width: `${progress}%`,
              }}
            />
          </Box>
          <Typography variant="caption" color="text.secondary">
            Menyiapkan ringkasan cashflow keluarga...
          </Typography>
          <Typography variant="caption" color="text.disabled">
            Kasin.ID PWA · v1.0
          </Typography>
        </Box>
      </Box>
      {children}
    </SplashTargetContext.Provider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    position: "relative",
    width: "100%",
    flex: 1,
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
    py: 6,
    color: "inherit",
    textDecoration: "none",
    cursor: "pointer",
  },
  ambientGlow: {
    position: "absolute",
    top: -32,
    right: -32,
    width: 240,
    height: 240,
    borderRadius: `${radiusTokens.pill}px`,
    background: gradientTokens.ambientPinkGlow,
    pointerEvents: "none",
  },
  centerStage: {
    position: "relative",
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    textAlign: "center",
  },
  logoHalo: {
    width: 108,
    height: 108,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.pinkWash",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  logoSquare: {
    position: "relative",
    width: 74,
    height: 74,
    borderRadius: `${radiusTokens.xl}px`,
    background: brandColors.primaryGradient,
    color: "primary.contrastText",
    border: "2px solid",
    borderColor: "background.paper",
    boxShadow: elevationTokens.primaryGlow,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  sparkleBadge: {
    position: "absolute",
    top: -8,
    right: -8,
    width: 26,
    height: 26,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "secondary.main",
    color: "secondary.contrastText",
    border: "2px solid",
    borderColor: "background.paper",
    boxShadow: elevationTokens.aiGlow,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1,
  },
  tagline: {
    maxWidth: 276,
    mt: 1,
  },
  chipRow: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 2,
    maxWidth: 320,
  },
  featureChip: {
    boxShadow: elevationTokens.level1,
  },
  chipPurple: {
    "& .MuiChip-icon": {
      color: "secondary.main",
    },
  },
  chipPink: {
    "& .MuiChip-icon": {
      color: "brand.pink",
    },
  },
  chipRose: {
    "& .MuiChip-icon": {
      color: "primary.main",
    },
  },
  footer: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1.5,
    pb: 2,
  },
  progressTrack: {
    width: 148,
    height: 4,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "grey.200",
    overflow: "hidden",
    mb: 0.5,
  },
  progressFill: {
    height: "100%",
    borderRadius: `${radiusTokens.pill}px`,
    background: brandColors.primaryGradient,
    transition: "width 1200ms ease-out",
  },
});
// #endregion
