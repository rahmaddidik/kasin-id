import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { payHouseholdDebt } from "@/lib/debtsLedger";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { payDebtSchema } from "@/schemas/asset.schema";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = payDebtSchema
    .required({ periodStart: true })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format pembayaran tidak valid.",
      },
      { status: 400 },
    );
  const { id } = await context.params;
  try {
    return Response.json(
      await payHouseholdDebt(
        getDatabase(),
        resolved.entry.householdId,
        resolved.entry.userId,
        id,
        parsed.data,
      ),
      {
        status: 201,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal mencatat pembayaran cicilan.");
  }
}
