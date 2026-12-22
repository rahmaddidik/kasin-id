import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AI_IMAGE_MIME_TYPES,
  AI_INLINE_MAX_BYTES,
  AI_MAX_MEDIA_BYTES,
  AI_MAX_TEXT_LENGTH,
} from "@/constants/ai";
import type { AiParseReceiptInput } from "@/schemas/ai.schema";
import { compressImageIfNeeded } from "@/utils/aiMediaUpload";
import { extractBase64FromDataUrl, readBlobAsBase64 } from "@/utils/fileBase64";
import {
  getCameraErrorMessage,
  resolveMediaErrorReason,
} from "@/utils/mediaPermissions";

export type CameraStatus = "idle" | "active" | "denied";

export interface UseReceiptCaptureOptions {
  onResetMutation: () => void;
  onTextFileLoaded: (text: string) => void;
}

const resolveImageMime = (file: File): AiParseReceiptInput["mimeType"] => {
  const mime = [...AI_IMAGE_MIME_TYPES, "application/pdf" as const].find(
    (value) => value === file.type.toLowerCase(),
  );
  if (mime) return mime;
  const extension = file.name.split(".").pop()?.toLowerCase();
  switch (extension) {
    case "heic":
      return "image/heic";
    case "heif":
      return "image/heif";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "pdf":
      return "application/pdf";
    default:
      return undefined;
  }
};

async function createImagePreview(
  blob: Blob,
  mimeType: AiParseReceiptInput["mimeType"],
): Promise<string | null> {
  if (mimeType === "application/pdf") return null;
  if (mimeType !== "image/heic" && mimeType !== "image/heif") {
    return (await readBlobAsBase64(blob)).dataUrl;
  }
  try {
    const { heicTo } = await import("heic-to/csp");
    const converted = await heicTo({
      blob,
      type: "image/jpeg",
      quality: 0.75,
    });
    return (await readBlobAsBase64(converted)).dataUrl;
  } catch {
    return null;
  }
}

export const useReceiptCapture = ({
  onResetMutation,
  onTextFileLoaded,
}: UseReceiptCaptureOptions) => {
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("idle");
  const [cameraErrorMessage, setCameraErrorMessage] = useState<string | null>(
    null,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [mediaBlob, setMediaBlob] = useState<Blob | undefined>(undefined);
  const [imageMimeType, setImageMimeType] =
    useState<AiParseReceiptInput["mimeType"]>(undefined);
  const [filename, setFilename] = useState<string | undefined>(undefined);

  const [fileError, setFileError] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const fileGeneration = useRef(0);
  const cameraGeneration = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const onResetRef = useRef(onResetMutation);
  onResetRef.current = onResetMutation;
  const onTextLoadedRef = useRef(onTextFileLoaded);
  onTextLoadedRef.current = onTextFileLoaded;

  const stopCamera = useCallback(() => {
    cameraGeneration.current++;
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraStatus((prev) => (prev === "active" ? "idle" : prev));
  }, []);

  useEffect(
    () => () => {
      fileGeneration.current++;
      stopCamera();
    },
    [stopCamera],
  );

  useEffect(() => {
    if (cameraStatus !== "active") return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    void video.play().catch(() => undefined);
  }, [cameraStatus]);

  const handleOpenCamera = async () => {
    resetCapture();
    onResetRef.current();
    stopCamera();
    const generation = ++cameraGeneration.current;
    setCameraErrorMessage(null);

    if (
      typeof window !== "undefined" &&
      (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    ) {
      nativeCameraInputRef.current?.click();
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
      } catch (constraintError) {
        const name =
          constraintError instanceof DOMException ? constraintError.name : "";
        if (name === "OverconstrainedError" || name === "NotFoundError") {
          stream = await navigator.mediaDevices.getUserMedia({ video: true });
        } else {
          throw constraintError;
        }
      }
      if (generation !== cameraGeneration.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;
      setCameraStatus("active");
    } catch (error) {
      if (generation !== cameraGeneration.current) return;
      stopCamera();
      setCameraErrorMessage(
        getCameraErrorMessage(resolveMediaErrorReason(error)),
      );
      setCameraStatus("denied");
    }
  };

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    if (!video.videoWidth || !video.videoHeight) return;
    const scale = Math.min(
      1,
      2400 / Math.max(video.videoWidth, video.videoHeight),
    );
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    fileGeneration.current++;
    setIsReading(false);
    setFileError(null);
    onResetRef.current();
    setPreviewUrl(dataUrl);
    setImageBase64(extractBase64FromDataUrl(dataUrl));
    setMediaBlob(undefined);
    setImageMimeType("image/jpeg");
    setFilename("kamera-struk.jpg");
    stopCamera();
  };

  const resetCapture = () => {
    fileGeneration.current++;
    setPreviewUrl(null);
    setImageBase64(undefined);
    setMediaBlob(undefined);
    setImageMimeType(undefined);
    setFilename(undefined);
    setFileError(null);
    setIsReading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (nativeCameraInputRef.current) nativeCameraInputRef.current.value = "";
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    resetCapture();
    onResetRef.current();
    stopCamera();
    setCameraStatus("idle");
    const generation = ++fileGeneration.current;
    setIsReading(true);
    try {
      if (!file.size || file.size > AI_MAX_MEDIA_BYTES)
        throw new Error("File kosong atau melebihi 6 MB.");
      if (
        /\.(csv|txt)$/i.test(file.name) ||
        file.type === "text/csv" ||
        file.type === "text/plain"
      ) {
        const content = await file.text();
        if (content.length > AI_MAX_TEXT_LENGTH)
          throw new Error(
            "Teks mutasi terlalu panjang. Bagi menjadi beberapa file.",
          );
        if (generation !== fileGeneration.current) return;
        setFilename(file.name.slice(0, 255));
        onTextLoadedRef.current(content);
        return;
      }
      const detectedMime = resolveImageMime(file);
      if (!detectedMime)
        throw new Error(
          "Gunakan file gambar JPEG, PNG, WebP, HEIC atau PDF mutasi.",
        );
      const prepared = await compressImageIfNeeded(file, detectedMime);
      const inline = prepared.blob.size <= AI_INLINE_MAX_BYTES;
      const base64 = inline
        ? (await readBlobAsBase64(prepared.blob)).base64
        : undefined;
      const preview = await createImagePreview(
        prepared.blob,
        prepared.mimeType,
      );
      if (generation !== fileGeneration.current) return;
      setFilename(prepared.filename);
      setPreviewUrl(preview);
      setImageBase64(base64);
      setMediaBlob(inline ? undefined : prepared.blob);
      setImageMimeType(prepared.mimeType);
    } catch (error) {
      if (generation === fileGeneration.current)
        setFileError(
          error instanceof Error ? error.message : "Gagal membaca file.",
        );
    } finally {
      if (generation === fileGeneration.current) setIsReading(false);
    }
  };

  return {
    cameraStatus,
    cameraErrorMessage,
    fileError,
    isReading,
    previewUrl,
    onPreviewError: () =>
      setPreviewUrl((current) => (current === previewUrl ? null : current)),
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
  };
};
