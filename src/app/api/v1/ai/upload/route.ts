import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import {
  AI_AUDIO_MIME_TYPES,
  AI_IMAGE_MIME_TYPES,
  AI_MAX_MEDIA_BYTES,
} from "@/constants/ai";
import { isHouseholdBlobPathname } from "@/lib/aiBlobPath";
import { resolveHomeApiEntry } from "@/lib/apiEntry";

export const maxDuration = 30;

export async function POST(request: Request): Promise<Response> {
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    return NextResponse.json(
      {
        message:
          "Penyimpanan media besar belum dikonfigurasi. Gunakan file lebih kecil (maks. 2,8 MB) atau input manual.",
      },
      { status: 503 },
    );
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json(
      { message: "Permintaan unggahan tidak valid." },
      { status: 400 },
    );
  }

  try {
    if (body.type === "blob.generate-client-token") {
      const resolved = await resolveHomeApiEntry();
      if (!resolved.ok) return resolved.response;
      if (
        !isHouseholdBlobPathname(
          body.payload.pathname,
          resolved.entry.householdId,
        )
      ) {
        return NextResponse.json(
          { message: "Path unggahan tidak valid." },
          { status: 400 },
        );
      }
    }

    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        return {
          allowedContentTypes: [
            ...AI_IMAGE_MIME_TYPES,
            "application/pdf",
            ...AI_AUDIO_MIME_TYPES,
          ],
          maximumSizeInBytes: AI_MAX_MEDIA_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 5 * 60 * 1000,
        };
      },
      onUploadCompleted: async () => undefined,
    });

    return NextResponse.json(jsonResponse);
  } catch {
    return NextResponse.json(
      { message: "Gagal menyiapkan unggahan media." },
      { status: 400 },
    );
  }
}
