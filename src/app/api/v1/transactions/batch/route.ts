import { createHouseholdAiTransactions } from "@/lib/aiTransactionsLedger";
import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { aiBatchCreateSchema } from "@/schemas/ai.schema";

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = aiBatchCreateSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Draft transaksi tidak valid.",
      },
      { status: 400 },
    );
  try {
    return Response.json(
      await createHouseholdAiTransactions(
        getDatabase(),
        resolved.entry.householdId,
        resolved.entry.userId,
        parsed.data.drafts,
      ),
      { status: 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal menyimpan transaksi AI.");
  }
}
