import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  archiveHouseholdPlanner,
  updateHouseholdPlanner,
} from "@/lib/plannersLedger";
import { plannerFormSchema } from "@/schemas/budget.schema";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const { id } = await context.params;
  try {
    const updated = await updateHouseholdPlanner(
      getDatabase(),
      resolved.entry.householdId,
      id,
      parsed.data,
    );
    return Response.json(updated, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memperbarui target planner.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const { id } = await context.params;
  try {
    await archiveHouseholdPlanner(
      getDatabase(),
      resolved.entry.householdId,
      id,
    );
    return Response.json(
      { id, deleted: true },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal menghapus target planner.");
  }
}
