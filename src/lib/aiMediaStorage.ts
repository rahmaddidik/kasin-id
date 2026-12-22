import "server-only";
import { del, get } from "@vercel/blob";
import { AI_MAX_MEDIA_BYTES } from "@/constants/ai";
import { isHouseholdBlobPathname } from "@/lib/aiBlobPath";
import { LedgerError } from "@/lib/ledgerErrors";

export async function readAndDeletePrivateAiBlob(
  pathname: string,
  householdId: string,
): Promise<{ base64: string; contentType: string }> {
  if (!isHouseholdBlobPathname(pathname, householdId)) {
    throw new LedgerError(403, "Akses media ditolak.");
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    throw new LedgerError(
      503,
      "Penyimpanan media sementara belum dikonfigurasi.",
    );
  }

  try {
    const result = await get(pathname, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) {
      throw new LedgerError(
        404,
        "File unggahan tidak ditemukan atau sudah kedaluwarsa. Silakan unggah ulang.",
      );
    }

    const reader = result.stream.getReader();
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > AI_MAX_MEDIA_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new LedgerError(413, "Ukuran file terlalu besar. Maksimal 6 MB.");
      }
      chunks.push(Buffer.from(value));
    }

    return {
      base64: Buffer.concat(chunks).toString("base64"),
      contentType: result.blob.contentType,
    };
  } finally {
    await del(pathname).catch(() => undefined);
  }
}
