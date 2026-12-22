import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  createHouseholdPlanner,
  readHouseholdPlannerOverview,
} from "@/lib/plannersLedger";
import { plannerFormSchema } from "@/schemas/budget.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  try {
    const overview = await readHouseholdPlannerOverview(
      getDatabase(),
      resolved.entry.householdId,
    );
    return Response.json(overview, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat target planner.");
  }
}

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = plannerFormSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ??
          "Format target planner tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await createHouseholdPlanner(
      getDatabase(),
      resolved.entry.householdId,
      parsed.data,
    );
    return Response.json(created, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menambahkan target planner.");
  }
}
