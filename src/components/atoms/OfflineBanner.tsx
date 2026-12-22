"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    setIsOffline(!window.navigator.onLine);
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <Box sx={styles.wrap} role="status" aria-live="polite">
      <Alert severity="warning" icon={<WifiOff size={16} />} sx={styles.alert}>
        Anda sedang offline. Sambungkan kembali ke internet untuk memuat atau
        menyimpan data terbaru.
      </Alert>
    </Box>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  wrap: {
    px: 4,
    pt: 2,
  },
  alert: {
    py: 0.5,
  },
});
// #endregion
