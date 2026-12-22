import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { archiveHouseholdDebt, updateHouseholdDebt } from "@/lib/debtsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { debtUpdateSchema } from "@/schemas/asset.schema";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = debtUpdateSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format cicilan tidak valid.",
      },
      { status: 400 },
    );
  }
  const { id } = await context.params;
  try {
    return Response.json(
      await updateHouseholdDebt(
        getDatabase(),
        resolved.entry.householdId,
        id,
        parsed.data,
      ),
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal memperbarui cicilan.");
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
    return Response.json(
      await archiveHouseholdDebt(getDatabase(), resolved.entry.householdId, id),
      {
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal menghapus cicilan.");
  }
}
