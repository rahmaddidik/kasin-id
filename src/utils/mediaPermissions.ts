export type MediaErrorReason =
  | "insecure_context"
  | "permission_denied"
  | "not_found"
  | "unsupported";

const AUDIO_MIME_CANDIDATES = [
  "audio/mp4",
  "audio/webm;codecs=opus",
  "audio/webm",
] as const;

export const pickSupportedAudioMime = (): string | undefined => {
  if (typeof MediaRecorder === "undefined") return undefined;
  return AUDIO_MIME_CANDIDATES.find((mime) =>
    MediaRecorder.isTypeSupported(mime),
  );
};

export const resolveMediaErrorReason = (error: unknown): MediaErrorReason => {
  const name = error instanceof DOMException ? error.name : "";
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return "permission_denied";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "not_found";
  }
  return "unsupported";
};

export const getVoiceErrorMessage = (
  reason: MediaErrorReason | null,
): string => {
  if (reason === "insecure_context") {
    return "Rekam mikrofon langsung membutuhkan HTTPS (atau localhost). Jalankan via HTTPS/tunnel, atau ketik/dikte langsung di kolom transkrip.";
  }
  if (reason === "permission_denied") {
    return "Izin mikrofon ditolak browser. Buka ikon pengaturan situs (aA / gembok) di address bar → Izinkan Mikrofon, lalu ketuk Coba Lagi.";
  }
  if (reason === "not_found") {
    return "Mikrofon tidak terdeteksi di perangkat ini. Anda tetap bisa mengedit transkrip di bawah.";
  }
  return "Browser tidak mendukung rekam audio langsung. Silakan ketik atau dikte di kolom transkrip.";
};

export const getCameraErrorMessage = (reason: MediaErrorReason): string => {
  if (reason === "insecure_context") {
    return "Kamera live membutuhkan HTTPS (atau localhost). Gunakan Kamera HP atau unggah foto struk.";
  }
  if (reason === "permission_denied") {
    return "Izin kamera ditolak browser. Buka ikon pengaturan situs (aA / gembok) → Izinkan Kamera, atau gunakan Kamera HP / Unggah Foto.";
  }
  if (reason === "not_found") {
    return "Kamera tidak terdeteksi. Gunakan Kamera HP atau unggah foto struk.";
  }
  return "Kamera live tidak tersedia. Gunakan Kamera HP atau unggah foto struk.";
};
