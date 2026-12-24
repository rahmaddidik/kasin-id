"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";
import { useShellHeader } from "@/providers/ShellHeaderContext";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface PageHeaderProps {
  title?: string;
  leftSlot?: ReactNode;
  showBack?: boolean;
  backFallback?: string;
  onBack?: () => void;
  rightSlot?: ReactNode;
}
// #endregion

// #region MAIN RENDER
export const PageHeader = ({
  title,
  leftSlot,
  showBack = false,
  backFallback,
  onBack,
  rightSlot,
}: PageHeaderProps) => {
  const router = useRouter();
  const shellHeader = useShellHeader();
  const registerHeader = shellHeader?.registerHeader;

  useEffect(() => registerHeader?.(), [registerHeader]);

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    const navigation = (
      window as Window & { navigation?: { canGoBack: boolean } }
    ).navigation;
    const canGoBack = navigation?.canGoBack ?? window.history.length > 1;
    if (backFallback && !canGoBack) {
      router.replace(backFallback);
      return;
    }
    router.back();
  };

  const headerElement = (
    <Box
      component="header"
      sx={shellHeader?.headerSlot ? styles.rootPortaled : styles.rootFallback}
    >
      <Box sx={styles.left}>
        {showBack && (
          <IconButton
            aria-label="Kembali"
            onClick={handleBack}
            sx={styles.backButton}
          >
            <ArrowLeft size={sizeTokens.iconSize} />
          </IconButton>
        )}
        {leftSlot ??
          (title ? (
            <Typography variant="h3" noWrap>
              {title}
            </Typography>
          ) : null)}
      </Box>
      {rightSlot && <Box sx={styles.right}>{rightSlot}</Box>}
    </Box>
  );

  return shellHeader?.headerSlot
    ? createPortal(headerElement, shellHeader.headerSlot)
    : headerElement;
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  rootPortaled: {
    width: "100%",
    height: sizeTokens.headerHeight,
    minHeight: sizeTokens.headerHeight,
    flexShrink: 0,
    px: 4,
    bgcolor: "background.paper",
    borderBottom: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    touchAction: "none",
  },
  rootFallback: {
    position: "sticky",
    top: 0,
    zIndex: 20,
    width: "auto",
    height: sizeTokens.headerHeight,
    minHeight: sizeTokens.headerHeight,
    flexShrink: 0,
    mx: -4,
    px: 4,
    bgcolor: "background.paper",
    borderBottom: "1px solid",
    borderColor: "divider",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 2,
    touchAction: "none",
  },
  left: {
    display: "flex",
    alignItems: "center",
    gap: 1,
    minWidth: 0,
    flex: 1,
  },
  backButton: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
    ml: -2.5,
    color: "text.primary",
    flexShrink: 0,
  },
  right: {
    display: "flex",
    alignItems: "center",
    gap: 1.5,
    flexShrink: 0,
  },
});
// #endregion
