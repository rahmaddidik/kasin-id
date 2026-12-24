import { chatResponse, withChatAccess } from "@/lib/chatAccess";
import { deleteChatMessage } from "@/lib/chatLedger";
import { getDatabase } from "@/lib/db";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; messageId: string }> },
) {
  const { id, messageId } = await params;
  return withChatAccess(
    async (member) => {
      await deleteChatMessage(getDatabase(), member, id, messageId);
      return chatResponse({ deleted: true });
    },
    [id, messageId],
  );
}
