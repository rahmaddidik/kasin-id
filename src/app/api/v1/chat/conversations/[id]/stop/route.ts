import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { stopActiveChatRuns } from "@/lib/chatQuota";
import { getDatabase } from "@/lib/db";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return withChatAccess(
    async (member) => {
      await stopActiveChatRuns(getDatabase(), member, id);
      return chatResponse({ stopped: true });
    },
    [id],
  );
}
