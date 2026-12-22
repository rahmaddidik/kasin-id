import { resolveHomeApiEntry } from "@/lib/apiEntry";
import {
  archiveHouseholdAccount,
  updateHouseholdAccount,
} from "@/lib/assetsLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { accountFormSchema } from "@/schemas/asset.schema";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = accountFormSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message: parsed.error.issues[0]?.message ?? "Format akun tidak valid.",
      },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  try {
    const updated = await updateHouseholdAccount(
      getDatabase(),
      resolved.entry.householdId,
      id,
      parsed.data,
    );
    return Response.json(updated, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memperbarui data akun.");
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
    const result = await archiveHouseholdAccount(
      getDatabase(),
      resolved.entry.householdId,
      id,
    );
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menghapus akun.");
  }
}
