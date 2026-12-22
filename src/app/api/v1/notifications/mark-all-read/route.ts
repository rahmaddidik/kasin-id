import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { markNotificationsRead } from "@/lib/notificationsLedger";

export async function POST() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  return Response.json(
    await markNotificationsRead(
      getDatabase(),
      resolved.entry.householdId,
      resolved.entry.userId,
    ),
  );
}
