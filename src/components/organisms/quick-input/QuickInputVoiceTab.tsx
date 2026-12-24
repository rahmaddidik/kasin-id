"use client";

// #region IMPORT
import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Fab from "@mui/material/Fab";
import Typography from "@mui/material/Typography";
import { ImageUp, Mic, ReceiptText, Sparkles, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { ChoiceChip } from "@/components/atoms/ChoiceChip";
import { FormTextField } from "@/components/molecules/FormTextField";
import { BottomSheetFooter } from "@/components/organisms/BottomSheet";
import {
  AI_INLINE_MAX_BYTES,
  AI_MAX_MEDIA_BYTES,
  AI_MAX_RECORDING_SECONDS,
} from "@/constants/ai";
import { PATH } from "@/constants/paths";
import { VOICE_SAMPLE_TRANSCRIPTS } from "@/data/aiSamples.mock";
import { useParseVoiceMutation } from "@/hooks/queries/useAi";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import { setAiReviewResult } from "@/lib/aiReviewStore";
import { useAppWorkspace } from "@/providers/AppWorkspaceContext";
import {
  type VoiceInputFormData,
  voiceInputFormSchema,
} from "@/schemas/ai.schema";
import { radiusTokens, sizeTokens } from "@/theme";
import { uploadAiMediaToBlob } from "@/utils/aiMediaUpload";
import { canUseMock } from "@/utils/featureAvailability";
import { generateSxStyle } from "@/utils/generateSxStyle";
import { getVoiceErrorMessage } from "@/utils/mediaPermissions";
// #endregion

// #region INTERFACE
export interface QuickInputVoiceTabProps {
  onNavigateScan: (scanMode: "receipt" | "mutation") => void;
}

const WAVE_BARS: readonly { id: string; height: number; odd: boolean }[] = [
  { id: "b1", height: 12, odd: false },
  { id: "b2", height: 20, odd: true },
  { id: "b3", height: 30, odd: false },
  { id: "b4", height: 18, odd: true },
  { id: "b5", height: 34, odd: false },
  { id: "b6", height: 24, odd: true },
  { id: "b7", height: 30, odd: false },
  { id: "b8", height: 16, odd: true },
  { id: "b9", height: 26, odd: false },
  { id: "b10", height: 14, odd: true },
] as const;
// #endregion

// #region MAIN RENDER
export const QuickInputVoiceTab = ({
  onNavigateScan,
}: QuickInputVoiceTabProps) => {
  const router = useRouter();
  const { cacheScope, householdId, mode } = useAppWorkspace();
  const isMock = canUseMock(mode);
  const canUploadAudio = mode === "household" && Boolean(householdId);
  const [isUploadingBlob, setIsUploadingBlob] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const parseVoiceMutation = useParseVoiceMutation();

  const form = useForm<VoiceInputFormData>({
    resolver: zodResolver(voiceInputFormSchema),
    defaultValues: {
      transcript: isMock ? VOICE_SAMPLE_TRANSCRIPTS[0].text : "",
    },
  });
  const transcript = form.watch("transcript");
  const {
    voiceState,
    transcriptStatus,
    errorReason,
    captureError,
    stoppedAtSizeLimit,
    seconds,
    audioBase64,
    audioBlob,
    audioMimeType,
    startRecording,
    stopRecording,
  } = useVoiceRecorder({
    maxRecordingBytes: canUploadAudio
      ? AI_MAX_MEDIA_BYTES
      : AI_INLINE_MAX_BYTES,
    onTranscript: (text) =>
      form.setValue("transcript", text, { shouldValidate: true }),
  });
  const hasTranscript = Boolean(transcript.trim());
  const hasAudio = Boolean(audioBase64 || audioBlob);
  const isRecording = ["starting", "listening", "stopping"].includes(
    voiceState,
  );

  const handleToggleMic = () => {
    if (voiceState === "listening") {
      void stopRecording();
      return;
    }
    parseVoiceMutation.reset();
    setUploadError(null);
    form.setValue("transcript", "");
    void startRecording();
  };

  const isProcessing =
    isUploadingBlob ||
    parseVoiceMutation.isPending ||
    form.formState.isSubmitting;

  const handleProcessAi = async (values: VoiceInputFormData) => {
    if (isRecording || (!values.transcript && !hasAudio)) return;
    setUploadError(null);

    let blobPathname: string | undefined;
    if (!audioBase64 && audioBlob) {
      if (!canUploadAudio || !householdId) {
        setUploadError(
          "Gunakan rekaman lebih singkat (maks. 2,8 MB) pada mode demo.",
        );
        return;
      }
      setIsUploadingBlob(true);
      try {
        blobPathname = await uploadAiMediaToBlob(
          audioBlob,
          "rekaman-suara.webm",
          householdId,
        );
      } catch (error) {
        setUploadError(
          error instanceof Error
            ? error.message
            : "Gagal mengunggah rekaman suara.",
        );
        return;
      } finally {
        if (mounted.current) setIsUploadingBlob(false);
      }
    }

    try {
      const result = await parseVoiceMutation.mutateAsync({
        transcript: values.transcript,
        audioBase64,
        blobPathname,
        mimeType: audioMimeType,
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
        id="quick-input-voice-form"
        component="form"
        onSubmit={form.handleSubmit(handleProcessAi)}
        sx={styles.root}
      >
        <Box sx={styles.voiceStage}>
          <Fab
            type="button"
            onClick={handleToggleMic}
            aria-label={
              voiceState === "listening"
                ? "Berhenti merekam"
                : "Mulai rekam suara"
            }
            variant="recording"
            disabled={
              isProcessing ||
              voiceState === "starting" ||
              voiceState === "stopping"
            }
            aria-pressed={voiceState === "listening"}
          >
            {voiceState === "listening" ? (
              <Square size={26} />
            ) : (
              <Mic size={30} />
            )}
          </Fab>

          <Box sx={styles.waveRow}>
            {WAVE_BARS.map((bar) => (
              <Box
                key={bar.id}
                sx={{
                  ...styles.waveBar,
                  height:
                    voiceState === "listening"
                      ? bar.height + 4
                      : bar.height * 0.75,
                  bgcolor: bar.odd ? "brand.aiPurple" : "primary.main",
                }}
              />
            ))}
          </Box>

          <Chip
            variant="outlined"
            size="small"
            label={
              voiceState === "listening"
                ? `Sedang merekam · ${seconds} detik`
                : voiceState === "denied"
                  ? "Mikrofon Tidak Tersedia"
                  : voiceState === "starting" || voiceState === "stopping"
                    ? "Menyiapkan rekaman..."
                    : hasAudio
                      ? "Rekaman siap"
                      : `Ketuk mikrofon · maks. ${AI_MAX_RECORDING_SECONDS} detik`
            }
            sx={styles.statusChip}
          />
        </Box>

        {voiceState === "denied" && (
          <Alert
            severity="warning"
            action={
              <Button
                type="button"
                size="small"
                disabled={isProcessing}
                onClick={handleToggleMic}
              >
                Coba Lagi
              </Button>
            }
          >
            {getVoiceErrorMessage(errorReason)}
          </Alert>
        )}

        {captureError && (
          <Alert
            severity={hasTranscript ? "warning" : "error"}
            action={
              !hasTranscript && (
                <Button
                  type="button"
                  size="small"
                  disabled={isProcessing}
                  onClick={handleToggleMic}
                >
                  Rekam ulang
                </Button>
              )
            }
          >
            {captureError}{" "}
            {hasTranscript
              ? "Teks yang ada tetap bisa diproses."
              : "Kamu juga bisa mengetik detail transaksi di bawah."}
          </Alert>
        )}
        {stoppedAtSizeLimit && (
          <Alert severity="info">
            Rekaman dihentikan mendekati batas ukuran. Bagian yang sudah terekam
            siap diproses.
          </Alert>
        )}
        {uploadError && <Alert severity="error">{uploadError}</Alert>}
        <Card sx={styles.transcriptCard}>
          <Typography variant="overline" color="primary.main">
            TRANSKRIP ATAU CATATAN
          </Typography>
          <FormTextField<VoiceInputFormData>
            name="transcript"
            label="Transkrip atau catatan"
            hideLabel
            multiline
            minRows={2}
            size="small"
            placeholder="Contoh: Beli belanjaan 185 ribu, bayar pakai Bank Jago."
          />
          {hasAudio && !hasTranscript && (
            <Typography role="status" variant="caption" color="text.secondary">
              Transkrip akan dibuat saat kamu memproses rekaman.
            </Typography>
          )}
          {voiceState === "listening" && transcriptStatus === "unavailable" && (
            <Typography role="status" variant="caption" color="text.secondary">
              Transkrip langsung tidak tersedia. Rekaman tetap berjalan.
            </Typography>
          )}
          {isMock && (
            <Box sx={styles.sampleRow}>
              {VOICE_SAMPLE_TRANSCRIPTS.map((sample) => (
                <ChoiceChip
                  key={sample.label}
                  size="small"
                  onClick={() =>
                    form.setValue("transcript", sample.text, {
                      shouldValidate: true,
                    })
                  }
                  label={sample.label}
                />
              ))}
            </Box>
          )}
        </Card>

        {parseVoiceMutation.isError && (
          <Alert
            severity="error"
            action={
              <Button
                type="button"
                size="small"
                onClick={() => void form.handleSubmit(handleProcessAi)()}
              >
                Ulangi
              </Button>
            }
          >
            {parseVoiceMutation.error instanceof Error
              ? parseVoiceMutation.error.message
              : "Gagal memproses suara"}
          </Alert>
        )}

        <Box sx={styles.shortcutGrid}>
          <Button
            type="button"
            onClick={() => onNavigateScan("receipt")}
            variant="actionCard"
          >
            <ReceiptText size={16} />
            <Typography variant="labelMedium" color="textPrimary">
              Scan Struk
            </Typography>
          </Button>
          <Button
            type="button"
            onClick={() => onNavigateScan("mutation")}
            variant="actionCard"
          >
            <ImageUp size={16} />
            <Typography variant="labelMedium" color="textPrimary">
              Upload Mutasi
            </Typography>
          </Button>
        </Box>

        <BottomSheetFooter>
          <Button
            type="submit"
            form="quick-input-voice-form"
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
            disabled={isRecording || (!hasTranscript && !hasAudio)}
          >
            {isUploadingBlob
              ? "Mengunggah rekaman..."
              : isProcessing
                ? "Memproses dengan Kasin.ID..."
                : !hasAudio && hasTranscript
                  ? "Proses teks"
                  : "Proses dengan Kasin.ID"}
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
  voiceStage: {
    minHeight: sizeTokens.quickInputStageMinHeight,
    p: 3,
    borderRadius: `${radiusTokens.lg}px`,
    bgcolor: "brand.aiBg",
    border: 1,
    borderColor: "brand.aiBorder",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  waveRow: {
    display: "flex",
    alignItems: "center",
    gap: 0.75,
    height: 36,
  },
  waveBar: {
    width: 4,
    borderRadius: `${radiusTokens.pill}px`,
  },
  statusChip: {
    borderColor: "brand.aiBorder",
    color: "brand.aiText",
  },
  transcriptCard: {
    p: 3,
    display: "flex",
    flexDirection: "column",
    gap: 2,
    border: 1,
    borderColor: "divider",
  },
  sampleRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 1.5,
  },
  shortcutGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 2,
  },
});
// #endregion
