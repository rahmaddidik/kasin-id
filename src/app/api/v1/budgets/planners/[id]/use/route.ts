import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { spendHouseholdPlanner } from "@/lib/plannersLedger";
import { plannerUseSchema } from "@/schemas/budget.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = plannerUseSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ??
          "Format penggunaan dana planner tidak valid.",
      },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  try {
    const result = await spendHouseholdPlanner(
      getDatabase(),
      resolved.entry.householdId,
      resolved.entry.userId,
      id,
      parsed.data,
    );
    return Response.json(result, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menggunakan dana target planner.");
  }
}
