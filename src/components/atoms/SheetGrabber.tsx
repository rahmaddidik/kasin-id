"use client";

// #region IMPORT
import Button from "@mui/material/Button";
import { styled } from "@mui/material/styles";
import type { MouseEventHandler, PointerEventHandler } from "react";
import { radiusTokens } from "@/theme";
// #endregion

// #region INTERFACE
export interface SheetGrabberProps {
  onClick?: MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  onPointerMove?: PointerEventHandler<HTMLButtonElement>;
  onPointerUp?: PointerEventHandler<HTMLButtonElement>;
  onPointerCancel?: PointerEventHandler<HTMLButtonElement>;
  ariaLabel?: string;
}
// #endregion

// #region MAIN RENDER
export const SheetGrabber = ({
  onClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ariaLabel = "Tutup panel",
}: SheetGrabberProps) => (
  <GrabberButton
    type="button"
    disableRipple
    aria-label={ariaLabel}
    onClick={onClick}
    onPointerDown={onPointerDown}
    onPointerMove={onPointerMove}
    onPointerUp={onPointerUp}
    onPointerCancel={onPointerCancel}
  />
);
// #endregion

// #region STYLES
const GrabberButton = styled(Button)(({ theme }) => ({
  width: "100%",
  height: "auto",
  minHeight: 28,
  padding: theme.spacing(2.5, 0, 1.5),
  flexShrink: 0,
  touchAction: "none",
  userSelect: "none",
  cursor: "grab",
  "&:active": { cursor: "grabbing" },
  "&:hover": { backgroundColor: "transparent" },
  "&::after": {
    content: '""',
    width: 36,
    height: 4,
    borderRadius: radiusTokens.pill,
    backgroundColor: theme.palette.grey[300],
    transition: "background-color 150ms ease",
  },
  "&:hover::after": { backgroundColor: theme.palette.grey[400] },
  "&.Mui-focusVisible": {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: -2,
  },
}));
// #endregion
