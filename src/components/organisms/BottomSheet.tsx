"use client";

// #region IMPORT
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { X } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { SheetGrabber } from "@/components/atoms/SheetGrabber";
import { useBottomSheetSwipe } from "@/hooks/useBottomSheetSwipe";
import { sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface BottomSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export interface BottomSheetFooterProps {
  children: ReactNode;
}

interface BottomSheetFooterContextValue {
  footerSlot: HTMLDivElement | null;
}
// #endregion

// #region MAIN RENDER
const BottomSheetFooterContext =
  createContext<BottomSheetFooterContextValue | null>(null);

export const BottomSheetFooter = ({ children }: BottomSheetFooterProps) => {
  const ctx = useContext(BottomSheetFooterContext);
  if (ctx === null) {
    return <>{children}</>;
  }
  if (!ctx.footerSlot) {
    return null;
  }
  return createPortal(children, ctx.footerSlot);
};

export const BottomSheet = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: BottomSheetProps) => {
  const paperRef = useRef<HTMLDivElement | null>(null);
  const closingRef = useRef(false);
  const [bodyEl, setBodyEl] = useState<HTMLDivElement | null>(null);
  const [footerSlotEl, setFooterSlotEl] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      closingRef.current = false;
    }
  }, [open]);

  const handleClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

  const { grabberProps, headerProps } = useBottomSheetSwipe({
    open,
    onClose: handleClose,
    paperRef,
    bodyEl,
  });

  const footerContextValue = useMemo(
    () => ({ footerSlot: footerSlotEl }),
    [footerSlotEl],
  );

  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={handleClose}
      slotProps={{
        paper: { ref: paperRef, sx: styles.paper },
      }}
    >
      <SheetGrabber {...grabberProps} />
      <Box {...headerProps} sx={styles.header}>
        <Box sx={styles.titleBlock}>
          <Typography variant="h3">{title}</Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <IconButton
          aria-label="Tutup"
          onClick={handleClose}
          sx={styles.closeButton}
        >
          <X size={sizeTokens.iconSize} />
        </IconButton>
      </Box>
      <BottomSheetFooterContext.Provider value={footerContextValue}>
        <Box ref={setBodyEl} sx={styles.body}>
          {children}
        </Box>
        <Box ref={setFooterSlotEl} sx={styles.footer}>
          {footer}
        </Box>
      </BottomSheetFooterContext.Provider>
    </Drawer>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  paper: {
    width: "100%",
    maxWidth: sizeTokens.mobileMaxWidth,
    mx: "auto",
    maxHeight: "88dvh",
    px: 4,
    pb: "calc(20px + env(safe-area-inset-bottom))",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 2,
    pt: 1,
    pb: 3,
    flexShrink: 0,
    touchAction: "none",
    userSelect: "none",
  },
  titleBlock: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  closeButton: {
    width: sizeTokens.touchTargetMin,
    height: sizeTokens.touchTargetMin,
    bgcolor: "grey.100",
    color: "text.primary",
    flexShrink: 0,
  },
  body: {
    overflowY: "auto",
    flex: 1,
    minHeight: 0,
    overscrollBehavior: "contain",
  },
  footer: {
    pt: 3,
    flexShrink: 0,
    "&:empty": {
      display: "none",
    },
  },
});
// #endregion
