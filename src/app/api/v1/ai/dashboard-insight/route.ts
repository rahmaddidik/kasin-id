// #region IMPORT
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import {
  generateHouseholdDashboardInsight,
  readHouseholdDashboardInsight,
} from "@/lib/dashboardInsightLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  dashboardInsightPeriodSchema,
  dashboardInsightRequestSchema,
} from "@/schemas/ai.schema";
// #endregion

// #region INTERFACE
// #endregion

// #region MAIN RENDER
export const maxDuration = 60;

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = dashboardInsightPeriodSchema.safeParse(
    new URL(request.url).searchParams.get("period"),
  );
  if (!parsed.success)
    return Response.json({ message: "Periode tidak valid." }, { status: 400 });
  try {
    const insight = await readHouseholdDashboardInsight(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data,
    );
    return Response.json(insight, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat saran cashflow.");
  }
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = dashboardInsightRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json({ message: "Periode tidak valid." }, { status: 400 });
  try {
    const insight = await generateHouseholdDashboardInsight(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data.period,
    );
    return Response.json(insight, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memperbarui saran cashflow.");
  }
}
// #endregion

// #region STYLES
// #endregion
