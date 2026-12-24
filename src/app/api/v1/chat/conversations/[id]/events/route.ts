import { withChatAccess } from "@/lib/chatAccess";
import { readChatRevision } from "@/lib/chatLedger";
import { getDatabase } from "@/lib/db";
import { LedgerError } from "@/lib/ledgerErrors";
import { createRevisionStream } from "@/lib/revisionStream";

export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const identity = new URL(request.url).searchParams.get("workspace");
  return withChatAccess(
    async (member) => {
      const pool = getDatabase();
      const initialRevision = await readChatRevision(pool, member, id);
      return createRevisionStream(
        request,
        async () => {
          try {
            return await readChatRevision(pool, member, id);
          } catch (error) {
            if (error instanceof LedgerError && error.status === 404)
              return null;
            throw error;
          }
        },
        "chat-changed",
        3000,
        initialRevision,
      );
    },
    [id],
    identity,
  );
}
