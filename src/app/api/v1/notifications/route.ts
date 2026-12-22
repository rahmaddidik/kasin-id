import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import { listNotifications } from "@/lib/notificationsLedger";
import { notificationListSchema } from "@/schemas/notification.schema";

export async function GET(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = notificationListSchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success)
    return Response.json(
      { message: "Filter notifikasi tidak valid." },
      { status: 400 },
    );
  const { householdId, userId } = resolved.entry;
  return Response.json(
    await listNotifications(getDatabase(), householdId, userId, parsed.data),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
