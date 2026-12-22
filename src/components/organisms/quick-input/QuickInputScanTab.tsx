"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import { ImageUp, ReceiptText, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { AiCalloutBanner } from "@/components/molecules/AiCalloutBanner";
import { FormTextField } from "@/components/molecules/FormTextField";
import { BottomSheetFooter } from "@/components/organisms/BottomSheet";
import { ScanReceiptViewfinder } from "@/components/organisms/quick-input/ScanReceiptViewfinder";
import { AI_IMAGE_MIME_TYPES } from "@/constants/ai";
import { PATH } from "@/constants/paths";
import { MUTATION_SAMPLE_TEXT } from "@/data/aiSamples.mock";
import { useParseReceiptMutation } from "@/hooks/queries/useAi";
import { useReceiptCapture } from "@/hooks/useReceiptCapture";
import { setAiReviewResult } from "@/lib/aiReviewStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type ScanInputFormData,
  scanInputFormSchema,
} from "@/schemas/ai.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import { uploadAiMediaToBlob } from "@/utils/aiMediaUpload";
import { canUseMock } from "@/utils/featureAvailability";
import { generateSxStyle } from "@/utils/generateSxStyle";
// #endregion

// #region INTERFACE
export interface QuickInputScanTabProps {
  initialScanMode: "receipt" | "mutation";
  onSwitchManual: () => void;
}
// #endregion

// #region MAIN RENDER
export const QuickInputScanTab = ({
  initialScanMode,
  onSwitchManual,
}: QuickInputScanTabProps) => {
  const router = useRouter();
  const { cacheScope, householdId, mode } = useAppWorkspace();
  const isMock = canUseMock(mode);
  const [isUploadingBlob, setIsUploadingBlob] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const parseReceiptMutation = useParseReceiptMutation();

  const form = useForm<ScanInputFormData>({
    resolver: zodResolver(scanInputFormSchema),
    defaultValues: {
      mode: initialScanMode,
      textContent:
        isMock && initialScanMode === "mutation" ? MUTATION_SAMPLE_TEXT : "",
    },
  });
  const scanMode = form.watch("mode");
  const textContent = form.watch("textContent");

  const {
    cameraStatus,
    cameraErrorMessage,
    fileError,
    isReading,
    previewUrl,
    onPreviewError,
    imageBase64,
    mediaBlob,
    imageMimeType,
    filename,
    fileInputRef,
    nativeCameraInputRef,
    videoRef,
    stopCamera,
    handleOpenCamera,
    handleCaptureFrame,
    handleFileChange,
    resetCapture,
  } = useReceiptCapture({
    onResetMutation: () => {
      parseReceiptMutation.reset();
      setUploadError(null);
      form.setValue("textContent", "");
    },
    onTextFileLoaded: (text) => {
      form.setValue("textContent", text);
      form.setValue("mode", "mutation");
    },
  });

  useEffect(() => {
    form.setValue("mode", initialScanMode);
  }, [initialScanMode, form]);

  const isProcessing =
    isUploadingBlob ||
    parseReceiptMutation.isPending ||
    form.formState.isSubmitting;

  const handleProcessScan = async (values: ScanInputFormData) => {
    setUploadError(null);
    let blobPathname: string | undefined;
    if (!imageBase64 && mediaBlob) {
      if (mode !== "household" || !householdId) {
        setUploadError(
          "Gunakan file lebih kecil (maks. 2,8 MB) pada mode demo.",
        );
        return;
      }
      setIsUploadingBlob(true);
      try {
        blobPathname = await uploadAiMediaToBlob(
          mediaBlob,
          filename || "dokumen",
          householdId,
        );
      } catch (error) {
        setUploadError(
          error instanceof Error
            ? error.message
            : "Gagal mengunggah dokumen. Silakan coba lagi.",
        );
        return;
      } finally {
        if (mounted.current) setIsUploadingBlob(false);
      }
    }

    try {
      const result = await parseReceiptMutation.mutateAsync({
        mode: values.mode,
        imageBase64,
        blobPathname,
        mimeType: imageMimeType,
        textContent:
          values.mode === "mutation" ? values.textContent : undefined,
        filename,
      });
      if (!mounted.current) return;
      setAiReviewResult(result, cacheScope);
      router.replace(PATH.aiReview);
    } catch {
      return;
    }
  };

  return (
    <FormProvider {...form}>
      <Box
        id="quick-input-scan-form"
        component="form"
        onSubmit={form.handleSubmit(handleProcessScan)}
        sx={styles.root}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={
            scanMode === "mutation"
              ? [
                  ...AI_IMAGE_MIME_TYPES,
                  "application/pdf",
                  ".csv",
                  ".txt",
                ].join(",")
              : AI_IMAGE_MIME_TYPES.join(",")
          }
          onChange={(event) => void handleFileChange(event)}
          style={{ display: "none" }}
        />
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept={AI_IMAGE_MIME_TYPES.join(",")}
          capture="environment"
          onChange={(event) => void handleFileChange(event)}
          style={{ display: "none" }}
        />

        {scanMode === "receipt" ? (
          <ScanReceiptViewfinder
            demo={isMock}
            cameraStatus={cameraStatus}
            cameraErrorMessage={cameraErrorMessage}
            previewUrl={previewUrl}
            filename={filename}
            hasFile={Boolean(imageBase64 || mediaBlob)}
            isReading={isReading}
            onPreviewError={onPreviewError}
            videoRef={videoRef}
            onOpenCamera={() => void handleOpenCamera()}
            onOpenNativeCamera={() => nativeCameraInputRef.current?.click()}
            onCaptureFrame={handleCaptureFrame}
            onPickFile={() => fileInputRef.current?.click()}
            onResetSample={resetCapture}
          />
        ) : (
          <Card sx={styles.mutationCard}>
            <Box sx={styles.mutationHeader}>
              <Typography variant="labelSemibold">
                Upload atau Tempel Mutasi Rekening
              </Typography>
              <Button
                type="button"
                size="small"
                variant="outlined"
                startIcon={<ImageUp size={14} />}
                onClick={() => fileInputRef.current?.click()}
              >
                {filename || "Pilih File"}
              </Button>
            </Box>
            {isReading ? (
              <Box sx={styles.mutationHeader}>
                <CircularProgress size={20} />
                <Typography variant="body2" color="text.secondary">
                  Menyiapkan file...
                </Typography>
              </Box>
            ) : imageMimeType === "application/pdf" ? (
              <Typography variant="body2" color="text.secondary">
                Dokumen PDF siap dipindai.
              </Typography>
            ) : previewUrl ? (
              <Box
                component="img"
                src={previewUrl}
                alt="Preview gambar mutasi"
                onError={onPreviewError}
                sx={styles.uploadedMutationImage}
              />
            ) : imageBase64 || mediaBlob ? (
              <Typography variant="body2" color="text.secondary">
                Preview tidak tersedia. File siap diproses.
              </Typography>
            ) : (
              <FormTextField<ScanInputFormData>
                name="textContent"
                label="Mutasi Rekening"
                hideLabel
                multiline
                minRows={4}
                size="small"
                placeholder="Tempel baris mutasi CSV/teks di sini..."
              />
            )}
          </Card>
        )}

        <Box sx={styles.modeGrid}>
          <Button
            type="button"
            onClick={() => {
              stopCamera();
              resetCapture();
              form.setValue("textContent", "");
              form.setValue("mode", "receipt");
            }}
            variant="actionCard"
            aria-pressed={scanMode === "receipt"}
          >
            <ReceiptText size={18} />
            <Box sx={styles.textStack}>
              <Typography variant="caption" color="textPrimary">
                Scan Struk
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Nota belanja
              </Typography>
            </Box>
          </Button>

          <Button
            type="button"
            onClick={() => {
              stopCamera();
              resetCapture();
              form.setValue("textContent", isMock ? MUTATION_SAMPLE_TEXT : "");
              form.setValue("mode", "mutation");
            }}
            variant="actionCard"
            aria-pressed={scanMode === "mutation"}
          >
            <ImageUp size={18} />
            <Box sx={styles.textStack}>
              <Typography variant="caption" color="textPrimary">
                Upload Mutasi
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Screenshot mutasi bank
              </Typography>
            </Box>
          </Button>
        </Box>

        {fileError && <Alert severity="error">{fileError}</Alert>}
        {uploadError && <Alert severity="error">{uploadError}</Alert>}
        {parseReceiptMutation.isError && (
          <Alert
            severity="error"
            action={
              <Button type="button" size="small" onClick={onSwitchManual}>
                Input Manual
              </Button>
            }
          >
            {parseReceiptMutation.error instanceof Error
              ? parseReceiptMutation.error.message
              : "Gagal membaca dokumen"}
          </Alert>
        )}

        <AiCalloutBanner badgeLabel="AI OCR">
          <Typography variant="caption" color="brand.aiText">
            {scanMode === "receipt"
              ? imageBase64 || mediaBlob
                ? `Siap mengekstrak item & nominal dari ${filename || "foto struk"}.`
                : isMock
                  ? "Kasin.ID otomatis ekstrak Superindo, 4 item, total Rp 385.000 & akun Bank Jago."
                  : "Ambil foto atau unggah gambar struk untuk diekstrak otomatis oleh Kasin.ID."
              : "Kasin.ID siap mengekstrak daftar transaksi dari mutasi rekening / screenshot."}
          </Typography>
        </AiCalloutBanner>

        <BottomSheetFooter>
          <Button
            type="submit"
            form="quick-input-scan-form"
            variant={isProcessing ? "aiProcessing" : "contained"}
            color="primary"
            size="large"
            fullWidth
            loading={isProcessing}
            loadingPosition="start"
            loadingIndicator={
              <Sparkles
                size={sizeTokens.iconSize}
                role="progressbar"
                aria-label="Sedang memproses"
              />
            }
            aria-busy={isProcessing}
            disabled={
              isReading ||
              cameraStatus === "active" ||
              (!isMock &&
                !imageBase64 &&
                !mediaBlob &&
                !(scanMode === "mutation" && textContent.trim()))
            }
          >
            {isUploadingBlob
              ? "Mengunggah dokumen..."
              : isProcessing
                ? "Memindai dengan Kasin.ID..."
                : "Scan & Proses dengan Kasin.ID"}
          </Button>
        </BottomSheetFooter>
      </Box>
    </FormProvider>
  );
};
// #endregion

// #region STYLES
const styles = generateSxStyle({
  root: {
    display: "flex",
    flexDirection: "column",
    gap: 2,
  },
  mutationCard: {
    p: 2.5,
    display: "flex",
    flexDirection: "column",
    gap: 1.5,
    border: 1,
    borderColor: "divider",
  },
  mutationHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 1,
  },
  uploadedMutationImage: {
    width: "100%",
    maxHeight: 200,
    borderRadius: `${radiusTokens.md}px`,
    objectFit: "contain",
    bgcolor: "grey.50",
  },
  modeGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 1.5,
  },
  textStack: {
    display: "flex",
    flexDirection: "column",
  },
});
// #endregion
