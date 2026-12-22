import { NextResponse } from "next/server";
import { parseAuthenticatedAiRequest } from "@/lib/aiRouteHelpers";
import { parseVoiceWithGemini } from "@/lib/gemini";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { getServerAccounts } from "@/lib/serverAccounts";
import { aiParseVoiceSchema } from "@/schemas/ai.schema";

export async function POST(request: Request) {
  const authResult = await parseAuthenticatedAiRequest(
    request,
    aiParseVoiceSchema,
    "Masukkan transkrip atau rekaman suara yang valid.",
    { allowHousehold: true },
  );
  if (!authResult.ok) return authResult.response;

  try {
    const accounts = await getServerAccounts({
      mode: authResult.mode,
      householdId: authResult.householdId,
      accessToken: authResult.accessToken,
    });
    const result = await parseVoiceWithGemini(authResult.data, {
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
