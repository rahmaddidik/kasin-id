import { type HandleUploadBody, put } from "@vercel/blob/client";
import {
  AI_BLOB_PREFIX,
  AI_BLOB_UPLOAD_PATH,
  AI_INLINE_MAX_BYTES,
} from "@/constants/ai";
import type { AiParseReceiptInput } from "@/schemas/ai.schema";
import { apiClient } from "@/services/apiClient";

type ReceiptMimeType = NonNullable<AiParseReceiptInput["mimeType"]>;

const COMPRESSION_STEPS: readonly { maxEdge: number; quality: number }[] = [
  { maxEdge: 2200, quality: 0.82 },
  { maxEdge: 1800, quality: 0.72 },
  { maxEdge: 1440, quality: 0.62 },
];

function loadBitmap(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal memuat gambar"));
    };
    img.src = objectUrl;
  });
}

function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}

async function compressRasterToJpeg(
  source: Blob,
  filename: string,
): Promise<{ blob: Blob; mimeType: ReceiptMimeType; filename: string } | null> {
  try {
    const img = await loadBitmap(source);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    let best: Blob | null = null;
    for (const step of COMPRESSION_STEPS) {
      const longest = Math.max(img.naturalWidth, img.naturalHeight, 1);
      const scale = Math.min(1, step.maxEdge / longest);
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const candidate = await canvasToJpegBlob(canvas, step.quality);
      if (!candidate) continue;
      if (!best || candidate.size < best.size) best = candidate;
      if (candidate.size <= AI_INLINE_MAX_BYTES) break;
    }

    if (!best) return null;
    const baseName = filename.replace(/\.[^.]+$/, "") || "dokumen";
    return {
      blob: best,
      mimeType: "image/jpeg",
      filename: `${baseName}.jpg`.slice(0, 255),
    };
  } catch {
    return null;
  }
}

export async function compressImageIfNeeded(
  file: File,
  mimeType: ReceiptMimeType,
): Promise<{ blob: Blob; mimeType: ReceiptMimeType; filename: string }> {
  if (mimeType === "application/pdf" || file.size <= AI_INLINE_MAX_BYTES) {
    return { blob: file, mimeType, filename: file.name.slice(0, 255) };
  }

  if (mimeType === "image/heic" || mimeType === "image/heif") {
    try {
      const { heicTo } = await import("heic-to/csp");
      const converted = await heicTo({
        blob: file,
        type: "image/jpeg",
        quality: 0.78,
      });
      if (converted.size <= AI_INLINE_MAX_BYTES) {
        const baseName = file.name.replace(/\.[^.]+$/, "") || "foto";
        return {
          blob: converted,
          mimeType: "image/jpeg",
          filename: `${baseName}.jpg`.slice(0, 255),
        };
      }
      const further = await compressRasterToJpeg(converted, file.name);
      if (further) return further;
    } catch {
      return { blob: file, mimeType, filename: file.name.slice(0, 255) };
    }
    return { blob: file, mimeType, filename: file.name.slice(0, 255) };
  }

  const compressed = await compressRasterToJpeg(file, file.name);
  if (compressed && compressed.blob.size < file.size) {
    return compressed;
  }
  return { blob: file, mimeType, filename: file.name.slice(0, 255) };
}

export async function uploadAiMediaToBlob(
  blob: Blob,
  filename: string,
  householdId: string,
): Promise<string> {
  const safeName =
    filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "media";
  const pathname = `${AI_BLOB_PREFIX}/${householdId}/${safeName}`;
  const { data } = await apiClient.post<{ clientToken: string }>(
    AI_BLOB_UPLOAD_PATH,
    {
      type: "blob.generate-client-token",
      payload: { pathname, multipart: false, clientPayload: null },
    } satisfies HandleUploadBody,
    { baseURL: "/" },
  );
  const result = await put(pathname, blob, {
    access: "private",
    token: data.clientToken,
  });
  return result.pathname;
}
