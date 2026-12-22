import { NextResponse } from "next/server";
import { parseAuthenticatedAiRequest } from "@/lib/aiRouteHelpers";
import { getDatabase } from "@/lib/db";
import { generateInsightWithGemini } from "@/lib/gemini";
import { recordInsightNotification } from "@/lib/notificationsLedger";
import { aiInsightsSchema } from "@/schemas/ai.schema";

export const maxDuration = 60;

export async function POST(request: Request) {
  const authResult = await parseAuthenticatedAiRequest(
    request,
    aiInsightsSchema,
    "Parameter insight tidak valid",
    { allowHousehold: true },
  );
  if (!authResult.ok) return authResult.response;

  const result = await generateInsightWithGemini(authResult.data);
  if (
    authResult.mode === "household" &&
    authResult.householdId &&
    authResult.userId
  ) {
    await recordInsightNotification(
      getDatabase(),
      authResult.householdId,
      authResult.userId,
      result.insight,
      result.engine,
    );
  }
  return NextResponse.json(result);
}
