import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { readAssetOverview } from "@/lib/assetsLedger";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;

  try {
    const overview = await readAssetOverview(
      getDatabase(),
      resolved.entry.householdId,
    );
    return Response.json(overview, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return handleLedgerError(error, "Gagal memuat daftar aset.");
  }
}
