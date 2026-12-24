export const streamHeaders = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "private, no-store, no-transform",
  "X-Accel-Buffering": "no",
};

export function createRevisionStream(
  request: Request,
  readRevision: () => Promise<string | null>,
  changeEvent: "ledger-changed" | "chat-changed",
  interval = 5000,
  initialRevision?: string,
) {
  const params = new URL(request.url).searchParams;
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
      let prefetched = initialRevision;
      const poll = async () => {
        try {
          const revision =
            prefetched !== undefined ? prefetched : await readRevision();
          prefetched = undefined;
          if (stopped) return;
          if (revision === null) {
            send("event: access-changed\ndata: {}\n\n");
            close();
            return;
          }
          if (lastRevision === null) {
            lastRevision = revision;
            send(`id: ${revision}\nevent: sync-ready\ndata: {}\n\n`);
          } else if (revision !== lastRevision) {
            lastRevision = revision;
            send(`id: ${revision}\nevent: ${changeEvent}\ndata: {}\n\n`);
          } else if (!ready) {
            send(`id: ${revision}\nevent: sync-ready\ndata: {}\n\n`);
          } else {
            send(": heartbeat\n\n");
          }
          ready = true;
          if (!stopped) timer = setTimeout(poll, interval);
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
