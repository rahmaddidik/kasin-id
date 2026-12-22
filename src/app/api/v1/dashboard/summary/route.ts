import { z } from "zod";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { readDashboardSummary } from "@/lib/dashboard";

const periodSchema = z.enum(["day", "week", "month", "year"]);

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const period = periodSchema.safeParse(
    new URL(request.url).searchParams.get("period"),
  );
  if (!period.success) {
    return Response.json({ message: "Periode tidak valid." }, { status: 400 });
  }

  const summary = await readDashboardSummary(
    resolved.entry.householdId,
    resolved.entry.userId,
    period.data,
  );
  return Response.json(summary, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
