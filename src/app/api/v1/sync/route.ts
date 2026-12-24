import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";

import { createRevisionStream, streamHeaders } from "@/lib/revisionStream";

export const maxDuration = 60;

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const expectedIdentity = params.get("workspace");
  const resolved = await resolveHomeApiEntry(expectedIdentity);
  if (!resolved.ok) {
    if (expectedIdentity && resolved.response.status === 409) {
      return new Response("event: access-changed\ndata: {}\n\n", {
        headers: streamHeaders,
      });
    }
    return resolved.response;
  }
  const { householdId, userId, role } = resolved.entry;
  if (params.get("household") !== householdId) {
    return new Response(null, { status: 403 });
  }

  return createRevisionStream(
    request,
    async () => {
      const result = await getDatabase().query<{
        revision: string;
        role: string;
      }>(
        `SELECT COALESCE(r.revision, 0)::text AS revision, m.role
       FROM household_members m
       LEFT JOIN household_sync_revisions r ON r.household_id = m.household_id
       WHERE m.household_id = $1 AND m.user_id = $2`,
        [householdId, userId],
      );
      const row = result.rows[0];
      return row?.role === role ? row.revision : null;
    },
    "ledger-changed",
  );
}
