import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import {
  deleteHouseholdTransaction,
  readHouseholdTransaction,
  updateHouseholdTransaction,
} from "@/lib/transactionsLedger";
import { transactionEditSchema } from "@/schemas/transaction.schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const { id } = await context.params;
  try {
    const tx = await readHouseholdTransaction(
      getDatabase(),
      resolved.entry.householdId,
      id,
    );
    return Response.json(tx, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat detail transaksi.");
  }
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = transactionEditSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format transaksi tidak valid.",
      },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  try {
    const updated = await updateHouseholdTransaction(
      getDatabase(),
      resolved.entry.householdId,
      id,
      parsed.data,
    );
    return Response.json(updated, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memperbarui transaksi.");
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
    const result = await deleteHouseholdTransaction(
      getDatabase(),
      resolved.entry.householdId,
      id,
    );
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal menghapus transaksi.");
  }
}
