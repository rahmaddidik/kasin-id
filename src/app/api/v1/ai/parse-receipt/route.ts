import { NextResponse } from "next/server";
import { parseAuthenticatedAiRequest } from "@/lib/aiRouteHelpers";
import { parseReceiptWithGemini } from "@/lib/gemini";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { getServerAccounts } from "@/lib/serverAccounts";
import {
  aiParseReceiptDemoSchema,
  aiParseReceiptSchema,
} from "@/schemas/ai.schema";

export async function POST(request: Request) {
  const authResult = await parseAuthenticatedAiRequest(
    request,
    aiParseReceiptSchema,
    "Unggah struk atau mutasi yang valid (maksimal 6 MB).",
    { allowHousehold: true, demoSchema: aiParseReceiptDemoSchema },
  );
  if (!authResult.ok) return authResult.response;

  try {
    const accounts = await getServerAccounts({
      mode: authResult.mode,
      householdId: authResult.householdId,
      accessToken: authResult.accessToken,
    });
    const result = await parseReceiptWithGemini(authResult.data, {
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
