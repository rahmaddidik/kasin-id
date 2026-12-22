import { z } from "zod";
import { readHouseholdAnalyticsReport } from "@/lib/analyticsLedger";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";

const analyticsQuerySchema = z.object({
  period: z.enum(["day", "week", "month", "year"]),
  offset: z.coerce.number().int().min(-12).max(0).default(0),
});

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const { searchParams } = new URL(request.url);
  const parsed = analyticsQuerySchema.safeParse({
    period: searchParams.get("period") ?? "month",
    offset: searchParams.get("offset") ?? 0,
  });

  if (!parsed.success) {
    return Response.json(
      { message: "Parameter laporan cashflow tidak valid." },
      { status: 400 },
    );
  }

  try {
    const report = await readHouseholdAnalyticsReport(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data.period,
      parsed.data.offset,
    );
    return Response.json(report, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat laporan cashflow.");
  }
}
