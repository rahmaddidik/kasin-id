import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import {
  AI_AUDIO_MIME_TYPES,
  AI_IMAGE_MIME_TYPES,
  AI_MAX_MEDIA_BYTES,
} from "@/constants/ai";
import { isHouseholdBlobPathname } from "@/lib/aiBlobPath";
import { getAppEntry } from "@/lib/appEntry";

export const maxDuration = 30;

export async function POST(request: Request): Promise<NextResponse> {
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
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const entry = await getAppEntry();
        if (entry.kind !== "home") {
          throw new Error("UNAUTHORIZED");
        }
        if (!isHouseholdBlobPathname(pathname, entry.householdId)) {
          throw new Error("INVALID_PATH");
        }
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
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "UNAUTHORIZED") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (message === "INVALID_PATH") {
      return NextResponse.json(
        { message: "Path unggahan tidak valid." },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { message: "Gagal menyiapkan unggahan media." },
      { status: 400 },
    );
  }
}
