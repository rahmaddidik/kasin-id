"use client";

// #region IMPORT
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import { Camera, ImageUp, ReceiptText, RotateCcw } from "lucide-react";
import type { RefObject } from "react";
import { radiusTokens, sizeTokens } from "@/theme";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface ScanReceiptViewfinderProps {
  demo?: boolean;
  cameraStatus: "idle" | "active" | "denied";
  cameraErrorMessage?: string | null;
  previewUrl: string | null;
  filename?: string;
  hasFile: boolean;
  isReading: boolean;
  onPreviewError: () => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  onOpenCamera: () => void;
  onOpenNativeCamera?: () => void;
  onCaptureFrame: () => void;
  onPickFile: () => void;
  onResetSample: () => void;
}

const SAMPLE_RECEIPT_ITEMS = [
  { name: "Beras Pandan 5kg", price: "Rp 74.500" },
  { name: "Minyak Goreng 2L", price: "Rp 38.000" },
  { name: "Susu & Buah Segar", price: "Rp 152.500" },
  { name: "Kebutuhan Dapur", price: "Rp 120.000" },
] as const;
// #endregion

// #region MAIN RENDER
export const ScanReceiptViewfinder = ({
  demo = false,
  cameraStatus,
  cameraErrorMessage,
  previewUrl,
  filename,
  hasFile,
  isReading,
  onPreviewError,
  videoRef,
  onOpenCamera,
  onOpenNativeCamera,
  onCaptureFrame,
  onPickFile,
  onResetSample,
}: ScanReceiptViewfinderProps) => (
  <Box sx={styles.viewfinder}>
    {cameraStatus === "active" ? (
      <Box sx={styles.stageContainer}>
        <Box
          component="video"
          ref={videoRef}
          autoPlay
          playsInline
          muted
          sx={styles.videoPreview}
        />
      </Box>
    ) : isReading ? (
      <Box sx={styles.stageContainer}>
        <CircularProgress color="inherit" size={28} />
        <Typography variant="body2" color="inherit">
          Menyiapkan preview foto...
        </Typography>
      </Box>
    ) : previewUrl ? (
      <Box sx={styles.stageContainer}>
        <Box
          component="img"
          src={previewUrl}
          alt="Preview struk belanja"
          onError={onPreviewError}
          sx={styles.uploadedImage}
        />
        <Button
          type="button"
          variant="outlined"
          color="primary"
          size="small"
          startIcon={<RotateCcw size={14} />}
          onClick={onResetSample}
        >
          {demo ? "Gunakan Contoh Struk" : "Ulangi Foto"}
        </Button>
      </Box>
    ) : hasFile ? (
      <Box sx={styles.stageContainer}>
        <ReceiptText size={28} />
        <Typography variant="body2" color="inherit">
          {filename || "Foto struk"}
        </Typography>
        <Typography variant="caption" color="inherit">
          Preview tidak tersedia. Foto siap diproses.
        </Typography>
        <Button
          type="button"
          variant="outlined"
          color="primary"
          size="small"
          startIcon={<RotateCcw size={14} />}
          onClick={onResetSample}
        >
          Ulangi Foto
        </Button>
      </Box>
    ) : demo ? (
      <>
        <Card sx={styles.receiptMockCard}>
          <Box sx={styles.receiptRow}>
            <Typography variant="labelSemibold">SUPERINDO MART</Typography>
            <Typography variant="caption" color="text.secondary">
              20 Nov 10:42
            </Typography>
          </Box>
          <Box sx={styles.receiptItems}>
            {SAMPLE_RECEIPT_ITEMS.map((item) => (
              <Box key={item.name} sx={styles.receiptRow}>
                <Typography variant="caption" color="text.secondary">
                  {item.name}
                </Typography>
                <Typography variant="caption" color="text.primary">
                  {item.price}
                </Typography>
              </Box>
            ))}
          </Box>
          <Box sx={styles.laserLine} />
          <Box sx={styles.receiptRow}>
            <Typography variant="labelSemibold">TOTAL STRUK</Typography>
            <Typography variant="labelSemibold" color="primary.main">
              Rp 385.000
            </Typography>
          </Box>
          <Box sx={styles.qrisTag}>
            <Typography variant="caption" color="brand.aiText">
              QRIS · Bank Jago terdeteksi
            </Typography>
          </Box>
        </Card>

        <Box sx={styles.viewfinderStatus}>
          <Box sx={styles.greenDot} />
          <Typography variant="caption" color="inherit">
            Struk terbaca · Kasin.ID OCR AI
          </Typography>
        </Box>
      </>
    ) : (
      <Box sx={styles.stageContainer}>
        <ReceiptText size={sizeTokens.controlHeight} />
        <Typography variant="body2" color="inherit" align="center">
          Ambil atau unggah foto struk yang jelas.
        </Typography>
      </Box>
    )}

    {cameraStatus === "denied" && (
      <Alert
        severity="warning"
        action={
          onOpenNativeCamera ? (
            <Button type="button" size="small" onClick={onOpenNativeCamera}>
              Kamera HP
            </Button>
          ) : undefined
        }
      >
        {cameraErrorMessage ??
          "Akses kamera dibatasi browser. Silakan unggah foto struk."}
      </Alert>
    )}

    <Box sx={styles.captureActionsRow}>
      <Button
        type="button"
        size="small"
        variant={cameraStatus === "active" ? "contained" : "outlined"}
        color="primary"
        startIcon={cameraStatus === "active" ? undefined : <Camera size={14} />}
        onClick={cameraStatus === "active" ? onCaptureFrame : onOpenCamera}
        sx={cameraStatus === "active" ? undefined : styles.darkOutlineBtn}
      >
        {cameraStatus === "active" ? "Ambil Foto Struk" : "Kamera"}
      </Button>
      <Button
        type="button"
        size="small"
        variant="outlined"
        startIcon={<ImageUp size={14} />}
        onClick={onPickFile}
        sx={styles.darkOutlineBtn}
      >
        Unggah Foto
      </Button>
    </Box>
  </Box>
);
// #endregion

// #region STYLES
const styles = generateSxStyle({
  viewfinder: {
    minHeight: sizeTokens.quickInputStageMinHeight,
    p: 2.5,
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "grey.900",
    color: "common.white",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 1.5,
  },
  stageContainer: {
    width: "100%",
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 1.5,
  },
  videoPreview: {
    width: "100%",
    maxHeight: sizeTokens.quickInputCameraPreviewMaxHeight,
    borderRadius: `${radiusTokens.md}px`,
    objectFit: "contain",
    bgcolor: "common.black",
  },
  uploadedImage: {
    width: "100%",
    maxHeight: 190,
    borderRadius: `${radiusTokens.md}px`,
    objectFit: "contain",
  },
  receiptMockCard: {
    width: "100%",
    maxWidth: 290,
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.25,
    borderRadius: `${radiusTokens.md}px`,
  },
  receiptRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  receiptItems: {
    display: "flex",
    flexDirection: "column",
    gap: 0.5,
  },
  laserLine: {
    height: 3,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "primary.main",
  },
  qrisTag: {
    alignSelf: "flex-start",
    px: 1.5,
    py: 0.25,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "brand.aiBg",
  },
  viewfinderStatus: {
    px: 2,
    py: 0.5,
    borderRadius: `${radiusTokens.pill}px`,
    border: 1,
    borderColor: "grey.700",
    display: "flex",
    alignItems: "center",
    gap: 1,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: `${radiusTokens.pill}px`,
    bgcolor: "success.main",
  },
  captureActionsRow: {
    display: "flex",
    gap: 1.5,
  },
  darkOutlineBtn: {
    color: "common.white",
    borderColor: "grey.700",
    bgcolor: "transparent",
  },
});
// #endregion
