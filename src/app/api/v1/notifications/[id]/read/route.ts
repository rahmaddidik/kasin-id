import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { handleLedgerError } from "@/lib/ledgerErrors";
import { markNotificationsRead } from "@/lib/notificationsLedger";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  try {
    return Response.json(
      await markNotificationsRead(
        getDatabase(),
        resolved.entry.householdId,
        resolved.entry.userId,
        (await params).id,
      ),
    );
  } catch (error) {
    return handleLedgerError(error, "Gagal menandai notifikasi.");
  }
}
