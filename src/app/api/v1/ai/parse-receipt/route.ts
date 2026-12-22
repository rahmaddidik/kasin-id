import { NextResponse } from "next/server";
import { readAndDeletePrivateAiBlob } from "@/lib/aiMediaStorage";
import { parseAuthenticatedAiRequest } from "@/lib/aiRouteHelpers";
import { parseReceiptWithGemini } from "@/lib/gemini";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { getServerAccounts } from "@/lib/serverAccounts";
import {
  aiParseReceiptDemoSchema,
  aiParseReceiptSchema,
} from "@/schemas/ai.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  const authResult = await parseAuthenticatedAiRequest(
    request,
    aiParseReceiptSchema,
    "Unggah struk atau mutasi yang valid (maksimal 6 MB).",
    { allowHousehold: true, demoSchema: aiParseReceiptDemoSchema },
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
        imageBase64: base64,
        blobPathname: undefined,
      };
    }

    const accounts = await getServerAccounts({
      mode: authResult.mode,
      householdId: authResult.householdId,
      accessToken: authResult.accessToken,
    });
    const result = await parseReceiptWithGemini(input, {
      accounts,
      demo: authResult.mode === "demo",
    });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memproses dokumen.");
  }
}
