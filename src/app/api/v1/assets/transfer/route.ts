import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { transferHouseholdAssets } from "@/lib/assetsLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { transferAssetSchema } from "@/schemas/asset.schema";

export async function POST(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  const body = await request.json().catch(() => null);
  const parsed = transferAssetSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message:
          parsed.error.issues[0]?.message ?? "Format transfer tidak valid.",
      },
      { status: 400 },
    );
  }

  try {
    const created = await transferHouseholdAssets(
      getDatabase(),
      resolved.entry.householdId,
      resolved.entry.userId,
      parsed.data,
    );
    return Response.json(created, {
      status: 201,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memproses transfer aset.");
  }
}
