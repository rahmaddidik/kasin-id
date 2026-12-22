"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { Mic, Pencil, ScanLine } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/organisms/BottomSheet";
import { QuickInputManualTab } from "@/components/organisms/quick-input/QuickInputManualTab";
import { QuickInputScanTab } from "@/components/organisms/quick-input/QuickInputScanTab";
import { QuickInputVoiceTab } from "@/components/organisms/quick-input/QuickInputVoiceTab";
import {
  GLOBAL_SHEET,
  OVERLAY_PARAM,
  QUICK_INPUT_MODE,
} from "@/constants/overlays";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";

// #endregion

// #region INTERFACE
type InputMode = (typeof QUICK_INPUT_MODE)[keyof typeof QUICK_INPUT_MODE];
// #endregion

// #region MAIN RENDER
export const QuickInputSheet = () => {
  const { searchParams, replace, close } = useOverlayRoute();
  const isOpen =
    searchParams.get(OVERLAY_PARAM.sheet) === GLOBAL_SHEET.quickInput;
  const activeMode =
    (searchParams.get(OVERLAY_PARAM.mode) as InputMode | null) ??
    QUICK_INPUT_MODE.voice;
  const [scanMode, setScanMode] = useState<"receipt" | "mutation">("receipt");

  const switchMode = (
    mode: InputMode,
    nextScanMode?: "receipt" | "mutation",
  ) => {
    if (nextScanMode) {
      setScanMode(nextScanMode);
    }
    replace({
      [OVERLAY_PARAM.sheet]: GLOBAL_SHEET.quickInput,
      [OVERLAY_PARAM.mode]: mode,
    });
  };

  return (
    <BottomSheet
      open={isOpen}
      title="Catat dengan Kasin.ID"
      subtitle="Bicara santai, foto struk, atau input cepat"
      onClose={close}
    >
      <Box sx={styles.content}>
        <Box sx={styles.tabBar}>
          <Button
            size="small"
            variant={
              activeMode === QUICK_INPUT_MODE.voice ? "contained" : "text"
            }
            color={
              activeMode === QUICK_INPUT_MODE.voice ? "primary" : "neutral"
            }
            startIcon={<Mic size={16} />}
            onClick={() => switchMode(QUICK_INPUT_MODE.voice)}
            sx={styles.tabBtn}
          >
            Voice
          </Button>
          <Button
            size="small"
            variant={
              activeMode === QUICK_INPUT_MODE.scan ? "contained" : "text"
            }
            color={activeMode === QUICK_INPUT_MODE.scan ? "primary" : "neutral"}
            startIcon={<ScanLine size={16} />}
            onClick={() => switchMode(QUICK_INPUT_MODE.scan, "receipt")}
            sx={styles.tabBtn}
          >
            Scan
          </Button>
          <Button
            size="small"
            variant={
              activeMode === QUICK_INPUT_MODE.manual ? "contained" : "text"
            }
            color={
              activeMode === QUICK_INPUT_MODE.manual ? "primary" : "neutral"
            }
            startIcon={<Pencil size={16} />}
            onClick={() => switchMode(QUICK_INPUT_MODE.manual)}
            sx={styles.tabBtn}
          >
            Manual
          </Button>
        </Box>

        {isOpen && activeMode === QUICK_INPUT_MODE.voice && (
          <QuickInputVoiceTab
            onNavigateScan={(nextScan) =>
              switchMode(QUICK_INPUT_MODE.scan, nextScan)
            }
          />
        )}
        {isOpen && activeMode === QUICK_INPUT_MODE.scan && (
          <QuickInputScanTab
            initialScanMode={scanMode}
            onSwitchManual={() => switchMode(QUICK_INPUT_MODE.manual)}
          />
        )}
        {isOpen && activeMode === QUICK_INPUT_MODE.manual && (
          <QuickInputManualTab />
        )}
      </Box>
    </BottomSheet>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  content: {
    display: "flex",
    flexDirection: "column",
    gap: 3,
  },
  tabBar: {
    display: "grid",
    gridTemplateColumns: "repeat(3, 1fr)",
    gap: 1,
    p: 1,
    borderRadius: `${radiusTokens.md}px`,
    bgcolor: "grey.100",
  },
  tabBtn: {
    minHeight: sizeTokens.touchTargetMin,
  },
});
// #endregion
