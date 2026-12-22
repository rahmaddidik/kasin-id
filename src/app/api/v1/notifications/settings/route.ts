import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";
import {
  readNotificationSettings,
  updateNotificationSettings,
} from "@/lib/notificationsLedger";
import { notificationSettingsSchema } from "@/schemas/notification.schema";

export async function GET() {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  return Response.json(
    await readNotificationSettings(getDatabase(), resolved.entry.userId),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function PATCH(request: Request) {
  const resolved = await resolveHomeApiEntry();
  if (!resolved.ok) return resolved.response;
  const parsed = notificationSettingsSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      { message: "Preferensi tidak valid." },
      { status: 400 },
    );
  return Response.json(
    await updateNotificationSettings(
      getDatabase(),
      resolved.entry.userId,
      parsed.data,
    ),
  );
}
