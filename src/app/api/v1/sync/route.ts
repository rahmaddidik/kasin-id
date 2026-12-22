import { resolveHomeApiEntry } from "@/lib/apiEntry";
import { getDatabase } from "@/lib/db";

export const maxDuration = 60;

const streamHeaders = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "private, no-store, no-transform",
  "X-Accel-Buffering": "no",
};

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

  const encoder = new TextEncoder();
  let lastRevision =
    request.headers.get("Last-Event-ID") || params.get("revision") || null;
  let stopped = false;
  let ready = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let detachAbort: (() => void) | undefined;
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    clearTimeout(deadline);
    detachAbort?.();
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const close = () => {
        if (stopped) return;
        stop();
        try {
          controller.close();
        } catch {
          stop();
        }
      };
      detachAbort = () => request.signal.removeEventListener("abort", close);
      request.signal.addEventListener("abort", close, { once: true });
      if (request.signal.aborted) {
        close();
        return;
      }
      deadline = setTimeout(close, 50_000);
      const send = (value: string) => {
        if (stopped) return;
        try {
          controller.enqueue(encoder.encode(value));
        } catch {
          stop();
        }
      };
      const poll = async () => {
        try {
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
          if (stopped) return;
          const row = result.rows[0];
          if (!row || row.role !== role) {
            send("event: access-changed\ndata: {}\n\n");
            close();
            return;
          }
          if (lastRevision === null) {
            lastRevision = row.revision;
            send(`id: ${row.revision}\nevent: sync-ready\ndata: {}\n\n`);
          } else if (row.revision !== lastRevision) {
            lastRevision = row.revision;
            send(`id: ${row.revision}\nevent: ledger-changed\ndata: {}\n\n`);
          } else if (!ready) {
            send(`id: ${row.revision}\nevent: sync-ready\ndata: {}\n\n`);
          } else {
            send(": heartbeat\n\n");
          }
          ready = true;
          if (!stopped) timer = setTimeout(poll, 5_000);
        } catch {
          if (!stopped) {
            send("event: sync-unavailable\ndata: {}\n\n");
            close();
          }
        }
      };
      send("retry: 5000\n\n");
      if (!stopped) void poll();
    },
    cancel() {
      stop();
    },
  });

  return new Response(stream, {
    headers: streamHeaders,
  });
}
