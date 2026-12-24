export const AI_MAX_MEDIA_BYTES = 6 * 1024 * 1024;
export const AI_INLINE_MAX_BYTES = 2_800_000;
export const AI_BLOB_UPLOAD_PATH = "/api/v1/ai/upload";
export const AI_BLOB_PREFIX = "ai-temp";
export const AI_MAX_TEXT_LENGTH = 50_000;
export const AI_MAX_DRAFTS = 100;
export const AI_MAX_RECORDING_SECONDS = 120;
export const AI_RECORDING_BITS_PER_SECOND = 64_000;
export const AI_RECORDING_CHUNK_MS = 1_000;
export const AI_RECORDING_FINAL_CHUNK_RESERVE_BYTES = 512 * 1024;
export const AI_SILENCE_TIMEOUT_MS = 5_000;
export const AI_SILENCE_CHECK_INTERVAL_MS = 250;
export const AI_SILENCE_RMS_THRESHOLD = 0.02;

export const AI_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
] as const;
export const AI_AUDIO_MIME_TYPES = [
  "audio/webm",
  "audio/wav",
  "audio/mpeg",
  "audio/mp3",
  "audio/ogg",
  "audio/opus",
  "audio/aac",
  "audio/m4a",
  "audio/mp4",
  "audio/flac",
] as const;
