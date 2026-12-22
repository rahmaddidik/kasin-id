"use client";

// #region IMPORT
import Fab from "@mui/material/Fab";
import { AudioLines } from "lucide-react";
import { useOverlayRoute } from "@/hooks/useOverlayRoute";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const AiFab = () => {
  const { openQuickInput } = useOverlayRoute();

  return (
    <Fab
      aria-label="Catat dengan Kasin.ID"
      onClick={() => openQuickInput()}
      variant="ai"
    >
      <AudioLines size={24} />
    </Fab>
  );
};
// #endregion

// #region STYLES
// #endregion
