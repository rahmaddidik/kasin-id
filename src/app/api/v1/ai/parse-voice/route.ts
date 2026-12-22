import { NextResponse } from "next/server";
import { readAndDeletePrivateAiBlob } from "@/lib/aiMediaStorage";
import { parseAuthenticatedAiRequest } from "@/lib/aiRouteHelpers";
import { parseVoiceWithGemini } from "@/lib/gemini";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { getServerAccounts } from "@/lib/serverAccounts";
import { aiParseVoiceSchema } from "@/schemas/ai.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  const authResult = await parseAuthenticatedAiRequest(
    request,
    aiParseVoiceSchema,
    "Masukkan transkrip atau rekaman suara yang valid.",
    { allowHousehold: true },
  );
  if (!authResult.ok) return authResult.response;

  try {
    let input = authResult.data;
    if (input.blobPathname) {
      if (authResult.mode !== "household" || !authResult.householdId) {
        return NextResponse.json(
          { message: "Unggahan media hanya tersedia untuk buku kas Google." },
          { status: 400 },
        );
      }
      const { base64 } = await readAndDeletePrivateAiBlob(
        input.blobPathname,
        authResult.householdId,
      );
      input = {
        ...input,
        audioBase64: base64,
        blobPathname: undefined,
      };
    }

    const accounts = await getServerAccounts({
      mode: authResult.mode,
      householdId: authResult.householdId,
      accessToken: authResult.accessToken,
    });
    const result = await parseVoiceWithGemini(input, {
      accounts,
      demo: authResult.mode === "demo",
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memproses suara.");
  }
}
